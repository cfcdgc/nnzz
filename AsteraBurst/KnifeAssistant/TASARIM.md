# AB1 KNIFE ASSISTANT — tasarım (AsteraBurst, Burst Games)

**Tek cümle:** Tahta, gösterişli asistanın bağlı olduğu dev dönen ahşap bıçak çarkıdır; maskeli atıcı çarkı jantındaki kolundan
tutup çevirir ve her oyunda 1/5/10 bıçak fırlatır, bıçak asistanın silüetine ne kadar yakın saplanırsa o kadar büyük öder.

## Kararlar

| Tarih | Konu | Karar | Kim karar verdi | Kaynak |
|---|---|---|---|---|
| 1 Ara 2026 | Konsept | Gece sirki bıçak çarkı; halkalar dış / orta / silüete bitişik dar "Kıl Payı"; aynı dilime ikinci bıçak dilimi katlar; altın bıçak bonus tetiği | şef | `studio-kit/orkestra/rapor-2026-12-01/K1.md`, `orkestra/ORTAK-1aralik-burst.md` |
| 1 Ara 2026 | Ad ve logo | `KNIFE ASSISTANT` (ad kontrolü: knife 2, assistant 0) | şef | K1.md |
| 1 Ara 2026 | Baskın renk | zümrüt-krem çadır + yakut; sıcak ton ≤ %40 (soğuk zümrüt/teal, mor spot) | şef | ORTAK-1aralik-burst.md |
| 1 Ara 2026 | Yakut tonu | soğuk kırmızı (ton ~345–355°), ampuller soğuk beyaz, ahşap zümrüt-siyah lake; K2 sıcak pay %2,9 | ajan (kör testte sıcak pay %47 çıktığı için) | `K2-BRIF.md` |
| 1 Ara 2026 | Asistan | boyundan bileğe kapalı yakut payetli tulum, opera eldiveni, bacaklar bitişik, kaşı kalkık femme fatale; zarif ve tehlikeli, cinsel değil | şef notu; görünüş ajan | `K2-BRIF.md` |
| 1 Ara 2026 | Atıcının işi | jant kolunu tutup çarkı çevirir, öbür elinde bıçak yelpazesi (tahtaya değer) | şef notu; çözüm ajan | `K2-BRIF.md` |
| 1 Ara 2026 | K2 karesi | `k2_v2` seçildi (çark merkez x %50, tahta ~%90 Y) | ajan (öz denetim, şef onayı bekliyor) | `K2-stil-karesi.jpg`, `qa/k2/kiyas.jpg` |
| 1 Ara 2026 | Kapak taslağı | sunburst taslağı seçildi (yüz büyük, kelepçeli kollar konsepti anlatıyor, flare'den daha az göğüs vurgusu) | ajan; ızgara testi sahipte | `store/kapak-taslak.png`, `qa/k2/kapak-izgara.jpg` |
| — | Matematik, mod adları, maks. kazanç | yapılmadı | şef (matematik dalgası) | — |

## Duraklama (1 Ara 2026)
Şef matematiği bir süre durdurdu (Burst araştırması); aynı gün yeni kurallarla (`studio-kit/arastirma/BURST-YOL-HARITASI.md` §4–5,
`orkestra/ORTAK-1aralik-burst.md`) devam edildi. Mystery motordan silindi; slot dili (free spins, scatter) yok.

## Matematik kararları (1 Ara 2026, matematik ajanı; sayıların kanıtı `math/report.json`, `math/verify.log`)

| Konu | Karar | Kim (gerekçe) |
|---|---|---|
| Mod seti | 8 mod: `base` 1, `x5` 5, `x10` 10 (adet seçimi; bedel = bıçak sayısı), `base_ante` 1,5, `x5_ante` 7,5, `x10_ante` 15 (Gold Knives), `blindfold` 100 (satılan Blindfold Act), `firewheel` 300 (satılan Fire Wheel). Death Wheel satılmaz | şef (yol haritası §5) |
| Çark değerleri | dış 16 dilim, her ikinci dilim 0, ötekiler ×0,2–×1; orta 12 dilim ×1–×10; Kıl Payı 8 dilim ×25, ×40, ×50, ×75, ×100, ×250, ×500, ×1000 | ajan (küçük taban × büyük çarpan; ×1000 tek dilimde 60 px levha) |
| Dilim olasılığı | halka içinde her dilim eşit (çark döner); halkalar arası pay bıçak türüne göre sabit (`engine.js` T) | ajan (dürüst, ekrandan okunur) |
| Taban isabet | `base` ~%46 (bıçağın yarısı dış halkada, dış halkanın yarısı 0; sekme %20) | ajan (brif %30–50; kısa oturumda kazanç görmek, Burst ortancası) |
| Katlama | aynı dilimde k. bıçak ×2^(k−1); her turda ve her perdede sıfırdan | ajan (şef çekirdeği: ikinci ×2, üçüncü ×4) |
| Katlamanın dengesi | **sekme olasılığı bıçak sayısıyla artar: 1 bıçak %20, 5 bıçak %23, 10 bıçak %26** (atıcı acele eder). Katlama çok bıçakta beklenen ödemeyi artırıyordu; sekme bunu geri alır, bedel 1 başına RTP aynı kalır. Kurallarda açık yazılı | ajan (şef: "katlamayı adet arttıkça dengeleyen kural kurallarda açık yazılı olsun") |
| Altın bıçak | her bıçak ayrı ayrı 1/330 (Gold Knives: 1/140, ~2,4 kat); sekmez; halkası perdeyi seçer: dış %93 Blindfold, orta %6,6 Fire, Kıl Payı %0,4 Death | ajan (brif: doğal tetik 1/150–1/400 nesne; Death en nadir) |
| Birden çok altın bıçak | **her altın bıçak kendi perdesini açar**, perdeler sırayla (önce en içteki halka) | ajan (ilk taslakta "yalnız en içteki" kuralı 10 bıçaklık ante'de RTP'yi ~%1,5 düşürüyordu: birim bedel başına eşitlik bozuluyordu) |
| Perdeler | Blindfold: 10 atış, alkış ×1 +1. Fire: 10 atış, alkış ×3 +2, dış ×2. Death: asistan 8 atış, yalnız orta ve Kıl Payı, alkış ×10 +5, en az ×300. Perdede 0 dilimleri örtülü, sekme yok, altın bıçak yok | ajan (şef çekirdeği; "her alım öder" 0 dilim örtüsüyle doğal olarak sağlanır, taban kuralı gerekmez) |
| Satılan perdeler | `blindfold` 100×, `firewheel` 300×; kitap doğrudan perdedir (tur bıçağı yok) | şef (fiyat), ajan (yapı) |
| Kıl Payı sıklığı | tur bıçağında saplanan bıçağın %0,015'i (~1/8.400 bıçak); perdede Blindfold %0,025, Fire %0,05, Death %0,8 atış | ajan (ön ölçümde RTP %109 / std 22: Kıl Payı ve perdelerin orta payı kısıldı) |
| Maks. kazanç | 10.000× her modda doğal (perdede Kıl Payı ×250–×1000 × yüksek alkış ya da Death Wheel); tur orada durur | şef (sayı), ajan (yol) |
| RTP | hedef %96,22, her mod; doğal RTP her modda %95,4–96,8 aralığına ayarlandı, kalan fark katman içi küçük eğme | ajan |

## Matematik sonucu (1 Ara 2026, `math/report.json`; doğrulama `math/verify.log`)
- RTP her modda %96,22 (doğal %95,35–96,83, eğme |λ| ≤ 0,064). `base` lookup std 13,45 (`math/oynaklik.json`), isabet %46,5.
- Doğal perde sıklığı (bıçak başına): Blindfold 1/355, Fire 1/5.000, Death 1/82.500; Gold Knives ile 1/151, 1/2.121, 1/35.000.
- Maks. kazanç 10.000× her modda doğal turla (base 1/2,8 milyon tur; firewheel 1/2.406 alım). Death Wheel en düşük ×362,5 (taban kuralı
  bu derlemede hiç devreye girmedi; kural yine yazılı ve doğrulanıyor).
- Ayrıntı ve tablo: `math/KURALLAR-TASLAK.md`; olaylar `math/OLAYLAR.md`.

## Birleştirme kararları (1 Ara 2026, birleştirme ajanı)
| Konu | Karar | Kim (gerekçe) |
|---|---|---|
| Kit | AsteraBurst kiti v1.0.1 (ui-core 0.3.0), `kits/tools/kit-kur.js burst . --ikinci yok --tam`; oyunun `tools/kit-kur.js` ve `ui-olcum.js` köprüleri `burst`'ü kabul eder | şef (KIT-HAZIR.md) |
| Çark dilimi ↔ matematik | dilim `i` boyalı kamanın kendisi (merkezi `i × adım`); bıçak açısı `i × adım + sapma × adım/2`; Close Shave segmenti `k` = iç halka dilimi `k` (birebir) | ajan (boyalı kamalar 12 yönüne ortalı; şef notu "dilim indeksini banda birebir eşle") |
| Bıçak yeri | halka bandı içinde `yaricap`; asistanın silüeti + Close Shave bandı (9 px pay) yasak bölge: bıçak aynı dilimde en yakın boş noktaya kayar (`yerlesim.json` `yasak`) | ajan (bıçak hiçbir zaman asistana saplanmaz) |
| Asistan | çarka bağlı, çarkla döner; Death Wheel'de çark dikleşir, kelepçeler kırılır, sahneye iner, kendisi atar, sonunda geri bağlanır | ajan (şef notu) |
| Atıcı | boyalı figür kalçada bitiyor: açık bıçak çantasının arkasında durur (kesik gizli, kadraj içinde); dikeyde çarkın altında ortada | ajan (şef notu "sağ kenarda kesik") |
| Özel tur sunumu | kart ve sayaç yok: çark temizlenir, 0 dilimleri örtülür, ışık/renk değişir, resimli kart yok (şef 1 Ara: slot bonus kartı gibi duruyordu), kabuğun başlık şeridi (`hooks.ozelTur`); kapanış çarkın üstünde büyük altın levha | şef (sahip 1 Ara "slot gibi oluyor") |
| Büyük kazanç eşiği | BIG 50× · MEGA 250× · EPIC 1000× (taban bahis katı) | ajan (şef: "yalnız gerçekten büyük kazançta") |
| Tur süresi | 1 bıçak ~2,3 sn, 10 bıçak ~4,8 sn; turbo 1,0 / 1,8 sn (`qa/checks/ozet.txt`) | ajan (brif 2–6 sn, turbo ≤ 2 sn) |
| Ses | 32 olay + 3 müzik (ElevenLabs), metal sesleri marka kapısında: merkez frekans sınırı 7,0–7,6 kHz'e çıkarıldı (bıçak/jant sesleri doğası gereği parlak) | ajan (`ses/kaynak/istem.json` notları) |
| Çark boyu | 1280×720'de çark çapı ≥ %70 Y (ölçülen %73,3): sütunlar dışa (±425) ve aşağı (lambalar logonun altında), atıcı 1,0 ölçekte jant kolunda, üstte kitin TOTAL şeridine 40 birim pay | şef (K6 notu: K2'de %84) |
