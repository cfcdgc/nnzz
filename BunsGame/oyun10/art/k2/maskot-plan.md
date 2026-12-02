# Ahtapot krupiye — montaj planı (K2, 2 Aralık 2026)

Kaynak çizim `maskot-tam.png` (ham `art/gen/raw/maskot_v1.png`, 1024², şeffaf). Bu çizim **poz ve stil** hedefidir; oyunda maskot
bundan kesilmiş/yeniden üretilmiş ayrı parçalardan kurulur. **Mesh bükme yok**; her parça katı sprite, eklemler bir kostüm ya da
gövde kenarının **altında**. Hiçbir parça belirip kaybolmaz; katman sırası sabit. Yüzü örten nesne yok (puro ağız köşesinde, monokl
gözün üstünde ama gözü kapatmaz, kart yelpazesi başın yanında kalır).

## 1. Sahnedeki yeri
Masanın (tahtanın) sağ üst köşesi. Baş ve yelek köşenin sağında, raya yaslanmış; arka kollar masanın arkasına iner (çerçevenin
altında kalır), ön kollar rayın üstünden sarkar. Dizilimde ölçek 0,53 (baş ~140 px), merkez x ≈ 1088, üst y ≈ −6 (`k2-dizilim.png`).

## 2. Ayrı kesilecek parçalar (katman sırası arkadan öne)
| # | Parça | Pivot / eklem | Hangi kenarın altında |
|---|---|---|---|
| 1 | Arka kollar ×3 (sağ alt sarkan, sol alt, sağ orta yenli değil) | kök: yelek alt eteği | yeleğin **dilimli alt eteği** kökü örter; uçları çerçevenin arkasına iner |
| 2 | Yelek gövdesi (çizgili yelek + papyon + saat zinciri) | gövde merkezi | — (başın ve kolların kök örtüsü) |
| 3 | Baş (manto) | papyonun üst kenarı | başın alt kenarı **yaka/papyonun altında** |
| 4 | Göz kapakları ×2 (açık / yarı kapalı / kapalı: yalnız kırpma için doku takası) | göz merkezi | başın içinde |
| 5 | Kaşlar ×2 | göz üstü | başın içinde |
| 6 | Siper (yeşil selüloit vizör) | alın bandı | bant başın üstünü sarar, siperlik öne taşar |
| 7 | Monokl + zincir (zincir 4 halka) | sağ göz çevresi; zincir halka halka sarkar (yay fiziği) | monokl çerçevesi göz kapağının üstünde |
| 8 | Puro + duman | ağız köşesi | dudak köşesi puronun kökünü örter |
| 9 | Ağız/sırıtış (3 hal: sırıtış, dişler sıkılı, "o") | ağız merkezi | — |
| 10 | Ön kollar ×4: üst sol (kart yelpazesi), üst sağ (kırmızı fiş yığını), orta sol, ön kıvrık | kök: yelek eteği altı / yelek kol oyuğu | kök yeleğin eteği ya da kol oyuğunun altında |
| 11 | **Hat kolu** (oyunun mekaniği, ayrı parça) | sağ ray kenarı | kök çerçevenin sağ rayının **altından** çıkar |

## 3. Kol yapımı (dokunaç = kesme parça zinciri)
- Her kol 8–10 segment: her segment yuvarlak uçlu konik bir dilim, alt yüzünde krem vantuzlar; segmentler üst üste biner, bir
  sonraki segmentin yuvarlak başı öncekinin ucunu örter (opak, konturlu örtüşme). Uca doğru boyut %100 → %45 küçülür.
- Hareket: her segment bir önceki segmente göre açı alır; açılar ana dalga + gecikmeli takip (her segment bir öncekinin açısını
  20–40 ms gecikmeyle izler) → dalgalanan ama katı parçalı kol. Segment açısı sınırı ±18° (kırılma görünmesin).
- Uç parçaları: kart yelpazesi, fiş yığını ve **gömlek yeni** (beyaz manşet + altın kol düğmesi) uç segmentine yapışık; yen, uçtan
  bir önceki eklemi örter.
- **Hat kolu:** hattın 7 hücre merkezinden geçen çoklu çizgi hesaplanır; kol segmentleri bu çizgiye dizilir. Uzama: segmentler sağ
  rayın altından (maske) sırayla dışarı kayar, kol hat boyunca soldan sağa değil **sağdan sola** ilerler (köşedeki ahtapottan çıkar);
  geri çekilme tersine. Kazanan sembolün üstünden geçerken o sembolü hafifçe bastırır (sembolün kendi kazanç animasyonu başlar).
- **As kaydırma (wild iniş):** uç yeninden kart sırtı kayar (yen maskesi), hücreye düşer, 3D olmayan yatay sıkışmayla çevrilir
  (sırt → maça ası WILD), altın ×N rozeti yaylanarak çıkar. Bir spinde en çok 2–3 kol aynı anda tahtada.

## 4. Tepkiler
| Olay | Tepki |
|---|---|
| Boşta | nefes (yelek 1,5 % yaylanma, 3,2 sn), başın yavaş salınması, kolların kökten uca dalga (4–6 sn), puro dumanı, 4–7 sn'de bir göz kırpma, ara sıra göz ucuyla oyuncuya bakış, monokl zinciri sallanır |
| Spin | kart yelpazesini kapatıp karıştırma hareketi (üst sol kol), gözler makaralara iner |
| Küçük kazanç | hat kolu hattı izler, fiş yığınını hattın ucuna iter, sırıtış + kaş kalkar |
| Büyük kazanç | bütün ön kollar yukarı, kart yelpazesi açılır, puro ağızda döner, monokl düşer-zincirde sallanır (öngerilim: önce çökme, sonra kalkış, overshoot) |
| As / çarpan | yenden kart kayarken göz kırpar ("hile var"), as çevrildiğinde parmak yok: kol ucuyla rozete dokunur, rozet büyür |
| Bonus tetik | zarlar düşünce kart karıştırmayı durdurur, siper yukarı kalkar, iki göz açılır (tek uyanık an) |
| Mystery inişi | kart karıştırmayı durdurur, eğilip sütunlara bakar; 2 bonus sembolünde kollar rayı sıkar |
| Kayıp spin | omuz silker, purodan duman halkası |

## 5. Oyunda tam boy kontrol
Sahne kurulunca maskot oyunun içinde 1280×720'de tam boy bir kez görülecek (yüz açık mı, kopuk kol var mı, kök eteğin altında mı).
K2'de görüldü: `maskot-tam.png` sekiz kol, hepsi yelek eteğinin altından çıkıyor, el/parmak yok, yüz açık (`orkestra/kanit02/BG30-k2.jpg`).

## 6. Bir sonraki sanat sayfası (K2 sonrası)
Parça sayfası (şeffaf): baş, yelek gövdesi, siper, monokl + zincir halkaları, puro, göz kapağı halleri, ağız halleri, 3 boyda kol
segmenti + uç segmenti, gömlek yeni, kart yelpazesi, fiş yığını. Tahmini 2 sayfa × ~0,05 $.
