# Genie Loophole: maskot montaj planı (K2, 2 Aralık 2026)

Kaynak: `maskot-tam.png` (şeffaf, 1024×1536; ham `art/gen/raw/maskot_v1.png`). Oyundaki poz: cin lambanın sağ kenarında,
kuyruğu lambanın ağzından çıkar, sol eli tahtayı işaret eder, sağ elinde sözleşme tomarı. K2 dizilimindeki boy: 600 px (ekranın %83'ü).
560 px yükseklikte bakıldı (oyundaki 600 px'e yakın): yüzü örten nesne yok, kopuk uzuv yok, iki elde beşer parmak (işaret eden el ve tomarı tutan el), gözlük yüzün üstünde ama gözü örtmüyor.

## Yöntem (bağlayıcı dersler)
- **Mesh bükme yok.** Her parça katı kesme parça; yalnız döner, kayar, bütün figürle ölçeklenir.
- Kesik kenarları **kostüm kenarının altında** kalır; parçanın görünmeyen ucu (alt katmanda) bir miktar uzatılarak boyanır ki dönünce boşluk açılmasın.
- Katman sırası hiç değişmez; parça belirip kaybolmaz. `tex` takası yalnız göz kırpma ve ağız için.
- Kesimden sonra her parça kontrast zeminde tek tek ve oyunda tam boy bir kez görülür (Badger dersi).

## Parçalar ve eklemler
| Parça | Eklem (dönme noktası) | Hangi kenarın altında |
|---|---|---|
| Duman kuyruğu (3 dilim: kök, orta, uç) | bel bandı; dilimler birbirinin üstüne biner | bolero altındaki altın bel bandının altında; dilimler arası birleşme önceki dilimin macenta kenar çizgisinin altında |
| Gövde (sargı üst + bolero) | bel | ana parça, her şey buna bağlı |
| Baş (yüz + gözlük + tüy kalem + küpeler) | boyun dibi | bolero yakasının altında |
| At kuyruğu | pirinç saç halkası | pirinç halkanın altında (sarkaç gibi sallanır) |
| Sol kol (omuz → bilek, tek katı parça) | omuz | bolero kolunun kabarık kenarının altında |
| Sol el (işaret eden) | bilek | pirinç bileziğin altında |
| Sağ kol (omuz → bilek) | omuz | bolero kolunun altında |
| Sağ el + tomar sapı | bilek | pirinç bileziğin altında |
| Sözleşme tomarı (açılan kâğıt) | sapın altı | eldeki makaranın altında; uzunluğu kodla maske kaydırarak açılır/kapanır (bükme yok) |
| Göz kapakları (2 kare: açık, kırpık) + ağız (2–3 kare: sırıtma, şaşkın "o", gülme) | yüz | tex takası (izinli tek takas) |

## Tepkiler (her biri hazırlık → eylem → oturma, overshoot + ease)
| Olay | Hareket |
|---|---|
| Boşta | gövde nefesi (tüm figür ±1,5 % dikey, 3,5 sn), duman kuyruğu dilimleri faz kaymalı yavaş salınım (±4°, 5 sn), at kuyruğu sarkacı (gecikmeli takip), 3–6 sn'de göz kırpma, 8–12 sn'de bir oyuncuya bakıp gözlüğü burnunda iter (sol el), 15–20 sn'de bir tomarı açıp okuyormuş gibi bakar |
| Spin | öne eğilir (gövde −6°), sol el kısa bir "fiske" atar; duman kuyruğu geri savrulur, sonra oturur |
| Küçük kazanç | parmağından duman şeridi kazanan yol boyunca akar (soldan sağa, 0,6–0,9 sn); sırıtır; yanan mühre göz ucuyla bakar |
| Büyük kazanç | iki kolu yukarı, tomar yere kadar açılır, göz kırpar, kuyruk hızlı halka çizer; ağırlık: inişte gövde hafif çöker, sonra kalkar |
| Çarpan (mühür yanar) | tüy kalemi kulağından alıp mühre doğru imza atar gibi hareket eder (sol kol), mühür yanarken başını eğer |
| Bonus girişi | cin dumana dönüşüp lambanın ağzına girer (kuyruk önce, sonra gövde ölçeklenerek), lamba sallanır; gizli Unbottled'da tersine: tamamen çıkar, lamba genişler |
| Mystery | lambalar sütun sütun inerken eli gözlüğünde, 2 lamba görününce öne eğilir (öngerilim), sonuçta göz kırpar |
| Kayıp | omuz silker, tomara bir satır ekler gibi yazar |

## Riskler
- İşaret eden elin parmakları ince: kesimde parmak arası şeffaflık korunmalı; dönüşte bilezik altından el kenarı görünmemeli.
- Tomar uzun ve sağ kenara yakın: 1280×720'de x 1279'a kadar iniyor, dikey ekranda cinin yeri ayrıca planlanmalı.
