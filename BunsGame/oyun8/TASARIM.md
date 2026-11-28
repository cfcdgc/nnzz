# BG22 — Vampire Teller (BunsGame, 22. oyun) — tasarım (başlangıç, 27 Kasım 2026)

Durum (28 Kasım 2026): **v0.2.0** (Mystery kartsız, §3b; kit ui-core 0.2.4 sayım kuruşları). Önceki: 27 Kasım birleştirme, v0.1.0. K1 + K2 şefçe kabul (`SEF-NOTLARI.md`); motor `engine.js`,
matematik `math/` (`MATEMATIK.md`, olaylar `math/OLAYLAR.md`); sanat `art/out/`; animasyon tanımları `tools/anim_uret.py` →
`game/assets/semboller/*.json`, `game/assets/maskot.json`; ses `game/assets/ses/` (`ses/OLAYLAR.md`); sahne `game/sahne-oyun.js`,
kabuk `game/oyun.js`. Ölçümler ve kanıtlar `NOTLAR.md`, `orkestra/kanit27/BG22-ozet.md`.
Belgeler: `K1.md` (3 seçenek), `K2-BRIEF.md` (istem), `K2-DENETIM.md` (§6 sayılar), `K2-stil-karesi.jpg`, `K2-kiyas.jpg`.

## 1. Fikir (tek cümle)
Kan bankasının gece veznedarı tombul bir vampir yarasa, tahtanın tepesindeki soğutma borusundan sarkar, pipetle kan-sikke mevduatlarını
içer; içtikçe göbeği balon gibi şişer ve **göbeği çarpan sayacıdır**. (Ters köşe: vampir = veznedar, kan = para, bonus = "bileşik faiz".)

## 2. Mekanik (Özel: tut-ve-çevir + toplayıcı; Buns'ın son üç ailesi Yol/Hat/Küme değil, HYÖ-T değil)
- 5×4 tahta, her hücre dolu. Hücre türleri: **kan sikkesi** (değer taşır), **altın kadeh** (göbeğe +1/+2), **BONUS ay** (scatter),
  ve vampiri kovan **boş** nesneler: sarımsak, tahta kazık, kutsal su, yansımasız ayna (ödemez; karakter tepkisi için var).
- Her spinde yarasa ekrandaki bütün sikkeleri içer: ödeme = Σ sikke değeri × göbek çarpanı.
- 3+ sikke düşerse **tut-ve-çevir**: sikkeler buz halkasıyla kilitlenir, kalan hücreler 3 kez yeniden döner, yeni sikke sayacı 3'e
  döndürür (çerçeve başlığında 3 kan damlası lambası); tahta dolarsa ya da sayaç biterse yarasa hepsini içer.
- Taban oyunda göbek her turda ×1'e döner. Her tur bağımsızdır (Stake RGS durumsuz).
- Düşük volatilite kaldıraçları (matematikte ölçülecek, hedef taban lookup std ≤ 7,5, `math/oynaklik.json`): sikke değerleri küçük
  (0,1×–2× ağırlıklı, nadir 5×/10×/25×), isabet yüksek (taslak hedef %35–45), tabanda göbek ×1–×5, kuyruk yalnız nadir büyük sikke +
  kadeh birleşiminde. Büyük sayılar göbekten gelir: "küçük toplam × büyük çarpan".
- RTP her modda **%96,69**; maks. **5.000×**, her modda doğal turda ulaşılabilir.

## 3. Modlar ve bonuslar (BUNSGAME §4; fiyatlar matematikten çıkacak, aşağıdakiler taslak)
| # | Mod | Taslak fiyat | Kural |
|---|---|---:|---|
| 1 | base | 1× | yukarıdaki |
| 2 | **Night Rate** (ante) | 2× | BONUS ay daha sık; aç/kapa, kapatılana kadar açık |
| 3 | **Midnight Snack** (tek spin) | ~100× | tek tut-ve-çevir turu, en az 6 sikkeyle başlar, göbek ×3'ten; hiç ödemeyen alım %0 |
| 4 | **Night Shift** (3 ay) | ~100× | 10 bedava spin; göbek spinler arasında sıfırlanmaz, kadehler biriktirir |
| 5 | **Compound Interest** (4 ay) | ~250× | 10 bedava spin; sikkeler bütün bonusta yapışkan, yarasa onları **her spinde yeniden** içer; göbek her spin ×1 |
| 6 | **Mystery Donor** | ~200–330× | Night Shift / Compound Interest / Blood Moon; **boş yok**; paylar alım menüsü kartında ve kurallarda yazılır. **v0.2.0: Mystery kartı yok**, sonuç açılış spininde düşen BONUS ay sayısıyla görülür (§3b) |
| — | **Blood Moon** (5 ay, gizli) | satılmaz | yapışkan sikkeler + sıfırlanmayan göbek + göbek ×5'ten başlar; menüde hiç yok |
Bonuslar kural olarak ayrı; her birinin açılış resmi ve ışığı ayrı (Night Shift: soğuk mavi gece; Compound Interest: kasa kapısı
açılır, altın ışık; Blood Moon: kızıl ay, kırmızı ışık). Bonus giriş kartı kitten. (v0.1.0'da Mystery kartı da kittendi; v0.2.0'da kaldırıldı, §3b.)

## 3b. Mystery Donor sunumu (v0.2.0, 28 Kasım 2026, sahibin sözü: "mysterylerde sadece spinde kaç bonus gelecek heyecanı olacak, yan yana dizme şeyi olmasın")
- Satın alınca kitin Mystery kartı (sonuçları yan yana dizen rulet) **gösterilmez**: sahne motorun `mystery` olayını yalnız işaretler,
  `hooks.mystery` çağrılmaz (`game/sahne-oyun.js` `OLAY.mystery`).
- Sonuç **açılış spininde** görülür: motor çekilen bonusa göre tam 3 / 4 / 5 BONUS ay koyar (Night Shift / Compound Interest / Blood
  Moon; 9.000 + 1.200 kitapta doğrulandı, `checks mystery`). Makaralar soldan sağa durur; **2 ay ekrandayken** kalan makaralar
  yavaşlar ve vurgulanır, duran hücreler kararır (ay hariç), yarasa `anticipate` tepkisiyle gözlerini büyütür ve sütuna bakar.
  Gerilim yalnız ekrandaki duruma bağlı: motorun `anticipation` dizisi ile kitin kuralı aynı makaraları seçer (checks karşılaştırır).
- Mystery açılışında beklenti **süper turboda da** oynar (turbo süreleriyle); tabanda süper turbo beklentiyi atlamaya devam eder.
  Karar: ajan (Mystery'nin bütün gösterisi bu an; süper turbo yine kısa tutar).
- Aylar **tek tek sayılır** (sütun sırasıyla 1, 2, 3…: her ayın üstünde boyalı rakam, perdesi yükselen `moon_hit`), sonra kitin bonus
  giriş kartı bonusun adını yazar. Bu sayım taban ve Night Rate tetiklemelerinde de aynı. Karar: ajan (sayının bonusu belirlediği okunsun).
- BunsGame'de "boş" sonuç yok; Mystery her zaman 3+ ay gösterir. Paylar (%60/%33/%7) kurallar sayfasında ve alım menüsü kartında yazılı.
  Motor ve matematik değişmedi (`verify` geçer, RTP %96,69, taban std 6,774).

## 4. Palet (K2'den ölçüldü)
- Arka plan: buz camgöbeği / nane beyazı karolar (#BDF0EE, #E4FBF7), soğuk floresan ışık; tahtadan parlak (V 54 / 42).
- Tahta: koyu petrol-siyah düz panel (#0C1C20), buzlu çelik çerçeve, kırmızı conta, perçin.
- Vurgu: kan kırmızısı (#E0182D), altın (#FFC21A), turuncu ay (#FF8A1E), kobalt (#2F6BFF), turkuaz (#3FE3D2), krem.
- **Mor yok** (dalgada üç oyun mora düştü). Kit vurgu rengi (`--bui-accent`) önerisi: kan kırmızısı #E0182D (karar: ajan).
- Üretimde düzeltme: kazık, kadeh ve ay aynı sıcak ton bandında (20–40°) ölçüldü → kadeh limon-altın, kazık soluk huş/kül, ay turuncu.
- Bar zemini: alt şerit koyu petrol-yeşil karo zemin (#1E4A48 / #163836): bara sakin koyu taban (Underdog dersi).

## 5. Yerleşim (oyunda kodla; K2 model oranlarını tutmadı)
**Uygulanan (27 Kasım):** blok = boru + yarasa + kasa çerçevesi + tahta, birim hücre 116 (sanatın ölçeği), bütün olarak kabuğun
serbest alanına sığdırılır. 1280×720: tahta+çerçeve **%74,9 Y** (539 px), hücre ~96 px, tahta yatay merkezde (640), çerçeve tabanı ile
bar arasında ≥ 7 px zemin; bar koyu karo zeminin üstünde, bara değen sahne nesnesi yok. Boru ekranın tepesinde (yarısı kesik),
yarasa ×1,15 (elleri başlığın alt kenarında, ayakları boruda). Logo sol üst 256 px (%20 G) zincirinde hafif sallanır; vezne penceresi
solda, soğuk oda kapısı + uyarı lambası sağda, iki floresan, iki kan torbası. Dikey (720×1280, 390×844): logo üstte ortada, blok tam
genişlik, kapı/vezne gizli. Karar: ajan (hücre 116 yerine sığan en büyük ölçek; ≥ %74 kuralı ölçülerek).
- 5×4 kare hücre ~116 px (iç 580×464), tahta+çerçeve ~%49 G × ~%76 Y, yatay merkez %50, alt kenar ~%86 (bar çerçevenin altına biner).
- Yarasa tahtanın üstünde y 0–%22, ayakları ekranın tepesindeki boruda, iki kanat-eli çerçevenin üst kenarında: tahtaya yapışık
  (tahta+çerçeve+maskot ≈ %86+ Y).
- Logo sol üst ~%20 G, pirinç banka levhası, çerçeveye değer.
- Arka plan ayrı sayfa: K2'dekinden daha az eşya (ayrıntı oranı 0,77 → ≤ 0,6 hedef).

## 6. Maskotun işi
- **İçer (toplayıcı):** her ödemeli spinde pipeti sikkeden sikkeye uzatır, sikke boşalır, değeri göbeğe akar.
- **Şişer (çarpan sayacı):** göbek çarpanla büyür, üstündeki banka etiketi çarpanı yazar (kitin boyanmış rakamı, kodla).
- **Tepki verir:** sarımsak/kutsal su/ayna düşünce tiksinip başını çeker; BONUS ay düşünce gözleri büyür; büyük kazançta borudan tek
  ayakla sallanır.
- Kesme parça kukla (gövde bükülmez): gövde+göbek, göbek ayrı parça (kanat kenarı altından ölçeklenir), baş, iki kulak, gözler/göz
  bebekleri (makaraları izler), vizör, kanatlar (pelerin kenarı altına saklanan mafsal), iki kanat-el (çerçeveye tutunur, kaymaz),
  ayaklar (boruya kilitli), pipet (ayrı, yay boyunca uzar/kısalır). Tam boy kare kare kontrol (yüz örten uzuv yok).

## 7. Animasyon planı ("Poor animations" en sık ret nedenimiz; her biri hazırlık → eylem → oturma)
| Olay | Hareket |
|---|---|
| Boşta | sarkaç salınımı (küçük genlik, ease), kanatları sarıp açma 6–9 sn'de bir, kulak seğirmesi, göz kırpma, gözler imleci/makarayı izler. Arka plan sakin: floresan tek titreme, uyarı lambası yavaş döner |
| Spin | yarasa öne eğilir (öngerilim), damla lambaları yanar |
| Sikke düşüşü | sikke ağır iner, ezilip oturur, damla sallanır; yarasa dudak yalar |
| İçme (kazanç) | yarasa geri çekilir → pipeti uzatır → sikkenin içi pipete akar (kırmızı akış), sikke kararıp söner → göbek şişer (aşma + geri oturma, sulu sallanma) → küçük geğirme (ara sıra) |
| Kadeh | devrilir, akış göbeğe gider, etiket rakamı damgalanır (tek çarpan animasyonu) |
| Boş nesneler | sarımsak parlar/zıplar, kutsal su çalkalanır, ayna parlar ve yansıma yok şakası; yarasa tiksinir |
| Tut-ve-çevir | kilitlenen sikkede buz halkası "çıt", kırağı yayılır; damla lambaları tek tek söner/yeniden yanar; son çevirmede gerilim (yalnız ekrandaki duruma bağlı) |
| 2 ay (scatter beklentisi) | kalan sütunlar yavaşlar, diğer hücreler kararır, yarasanın gözleri büyür |
| Bonus girişi | soğuk oda kapısı buhar fışkırtarak açılır, yarasa sürüsü ekranı geçer, giriş kartı (kit) |
| Büyük kazanç | göbek patlayacak kadar şişer, yarasa borudan tek ayakla sallanır, sikkeler göbeğe yağar |
| Bonus çıkışı | kapı kapanır, kırağı çözülür, ışık normale döner |

## 8. Kararlar
| Karar | Kim |
|---|---|
| K1 seçeneği A (Vampire Teller) | ajan (şef onaylar/değiştirir) |
| Ad "Vampire Teller" ("Vampire Overdraft" yayıncı adı olduğu için atıldı) | ajan |
| K2 tek deneme (k2_v1) yeterli, ikinci deneme yapılmadı | ajan |
| Palet camgöbeği/kırmızı/altın, mor yok; `--bui-accent` #E0182D önerisi | ajan |
| Bonus adları ve taslak fiyatlar | ajan (fiyatlar matematikten çıkar) |

## 8b. Motor ve matematik kararları (27 Kasım 2026, matematik ajanı; ayrıntı ve sayılar `math/MATEMATIK.md`)
| Karar | Kim |
|---|---|
| Hücre çekimi: her açık hücre bağımsız; sikke / kadeh olasılığı faza göre (`engine.js` `T.prof`), gerisi dört boş nesneden biri (eşit) | karar: ajan |
| Ay: açılışta 0–5 makarada ay sayısı ağırlıkla çekilir, makaralar ve satır eşit olasılıklı; makara başına en çok bir ay; bedava spinde ay yok, yeniden tetikleme yok | karar: ajan |
| Tut-ve-çevir **3+ sikkeyle** başlar (taban, Night Rate, satın alım açılışı, Midnight Snack, Night Shift spinleri); Compound Interest ve Blood Moon'da yok (yapışkanlık zaten onların tutması) | karar: ajan |
| 1–2 sikke de öder (Σ × göbek): isabeti yüksek tutan ana kaldıraç | karar: ajan |
| Kadeh kilitlenir (hücreyi tutar) ama sayacı 3'e döndürmez; yalnız yeni sikke döndürür | karar: ajan |
| **Tahta dolarsa göbek ×2** (`fullBoard`); Night Shift'te katlanan göbek bonus boyunca kalır | karar: ajan |
| Kadeh değerleri: tabanda +1/+2; bonuslarda ve Snack'te +1/+2/+5/+10/+25/+50 (nadir dev kadehler göbeği ×50+'ya taşır: "küçük toplam × büyük göbek") | karar: ajan |
| Sikke değerleri: taban 0,2×–25× (ağırlık küçüklerde), Night Shift 0,1×–25× (daha küçük), Snack 0,2×–100×, yapışkan mevduat 0,2×–100× | karar: ajan |
| Her bedava spin en az bir sikke gösterir ("yarasa aç kalmaz"); her bonus alımı bir şey öder | karar: ajan |
| Midnight Snack: 6/7/8 sikkeyle (%60/28/12) açılır, göbek ×3'ten | karar: ajan |
| Blood Moon göbeği ×5'ten başlar, hiç sıfırlanmaz; sikkeler yapışkan | TASARIM §3 |
| Mystery Donor payları **%60 Night Shift · %33 Compound Interest · %7 Blood Moon** (boş yok), fiyat 250× | karar: ajan |
| Fiyatlar: Night Rate 2× · Midnight Snack 100× · Night Shift 100× · Compound Interest 250× · Mystery Donor 250× | karar: ajan (matematikten) |
| Night Rate std'si ≤ 7,5 tutulamaz (ay sıklığı 2× fiyatın kalan değerini bonuslardan verir); ham ve fiyata bölünmüş std raporlanır | karar: ajan |

## 8c. Birleştirme kararları (27 Kasım 2026, birleştirme ajanı)
| Karar | Kim |
|---|---|
| Sikkeler tahtada motorun jetonuyla (`C150`): sikke değeri **para** olarak (bahis × değer, kabuğun biçimcisi, kuruş altı tam) boyalı rakamla sikkenin yüzünde; kadehte `+n` (kit atlasında artı yok: `×` 45° döndürülerek) | karar: ajan |
| Kilitli hücre: hücre boyu koyu plaka (buzlu kenar + iki köşede kırağı) + yapışkan aktör; dönen şerit plakanın altında kalır | karar: ajan |
| İçme: pipet kodla çizilen kıvrık eğri (kuklanın kendi pipeti o sırada gizlenir), sikkeden sikkeye yılan sırası (sütun sütun), kan uçtan ağza akar, sikke kararır, göbek her yudumda biraz şişer; toplam sayaç plakası çerçevenin **alt bandında** (sembollerin üstünde değil), sonra `toplam ×göbek`, sonra kazanç | karar: ajan |
| Göbek büyüklüğü = çarpan (×1 → 1,0, ×10 → 1,2, ×50+ → 1,35), etiket boyalı `×n` | karar: ajan |
| Boş nesne şakası + yarasanın tiksinmesi yalnızca sikkesiz spinlerde (tabanda %45, bonusta %25), aksi hâlde içme sahnesi | karar: ajan |
| Arka plan yaşamı: floresanlar 2,2–3,4 sn'de bir kısa titrer (oda %13 kararır, kasanın içindeki soğuk ışık yanar), kan torbaları ve logo sallanır, kapının altından buhar, tahtada yavaş soğuk pus, zeminde sis | karar: ajan |
| Duvar levhaları oyunda ×3,8 doygun, kapı ×2,4, vezne ×2,0 (`tools/sahne_doygun.py`): oyun ekranında tek ton payı %53 → %38, canlı piksel %10,3 → %17,3 (ölçüm `NOTLAR.md`); kırmızı conta korundu | karar: ajan |
| Bonus giriş/çıkış: buhar patlaması + yarasa sürüsü + iris; Night Shift mavi, Compound Interest altın, Blood Moon kızıl ton ve `gizli` müzik | karar: ajan |
| Büyük kazanç: göbek 1,5'e kadar şişer, yarasa sağ ayağı etrafında sallanır (sahne kodu: kökü dönmeyen kukla), kan sikkeleri yağar | karar: ajan |
| Bonus kart görselleri 0,46 → 0,8 kırpıldı (`tools/kart_uret.py`); Mystery Donor amblemi kan torbası, Night Rate amblemi BONUS ay | karar: ajan |

## 9. Harcama
Görsel: K2 0,142344 $ + sanat 1,286208 $ = **1,428552 $** (`art/gen/spend.jsonl`); birleştirmede 0 $. Ses: **3.217 kredi** (`tools/ses-harcama.jsonl`).
