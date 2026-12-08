# AW35 Krampus Hamper — tasarım (AsteraWorks, slot, Küme + tumble)

Aşama A (4 Aralık 2026 gecesi): K2 + matematik. Aşama B (sanat, sahne, ses, birleştirme, test, paket) bu dosyadan devam eder.
Kurallar tek kaynak: `engine.js`. Olaylar: `math/OLAYLAR.md`. Sayılar yalnız `math/report.json` / `math/validation.json`'dan (§3).
K2 ve öz puan: `art/k2/` (`K2-PUAN.md`, `tabaka.jpg`). Şef notları ve kararlar: `SEF-NOTLARI.md`.

## 0. Kararlar tablosu
| Tarih | Kim | Karar | Gerekçe |
|---|---|---|---|
| 4 Ara | şef (K1) | AW35-A Krampus Hamper; Küme+tumble 8×6 5+; ek bonus **toplayıcı** (katalog tür 3) | `orkestra/k1-4aralik/K1-SLOT.md` §2 |
| 4 Ara | ajan | Sepet Krampus'un önünde, o arkasından kenara eğilir; taşıma kayışları kenardan omuzlarına çıkar ("sırtındaki sepet" hikâyesi kayışla) | Sepetin ön yüzü tahta olunca Krampus'un önden görünmesi gerekiyor; kayışlar omuz eklemini de örter (kural 18) |
| 4 Ara | ajan | Wild yok | Mekaniğin kahramanı kömür + sepet; küme tahtası wild'sız da sık öder (isabet ~%65) |
| 4 Ara | ajan | K1'in "kara zincir" yüksek sembolü yerine **zencefilli kurabiye adam**; inek çanı yüksek sembol değil **BONUS** sembolü | "Koyu zeminde koyu nesne yok" kuralı; K1 Ante ve Mystery'yi zaten "çan"la anlatıyor |
| 4 Ara | ajan | Bonusta toplama her spin (sepet sembolü gerekmez); sepet sembolleri bonusta kapak etiketini büyütür, her toplama +1 | K1 "etiket sıfırlanmaz, her toplamada +1"; şef kuralı 24 (bonusta büyüyen şey) her spin görünür |
| 4 Ara | ajan | The Long Night: iki kapak etiketi (sol/sağ yarı), ödeme M1×M2; her Long Night (doğal ya da Mystery) en az 300× öder ("overtime") | K1 + Mystery en üst sonuç tabanı (kurallar.md §6, "gizli bonus aynı özellik") |
| 4 Ara | ajan | Black Sleigh 8 spin, etiket ×10'dan; Krampusnacht 10 spin ×1'den; Long Night 10 spin ×3·×3'ten, 8×7 | Matematik: süper ~300×, gizli ortalama Mystery'yi %96,2'ye oturtacak boyda (~2.000×) |
| 4 Ara | ajan | Maks. kazanç **25.000×** (şef kuralı 25 hedefi) | Bonuslarda nadir ×100/×250/×500 sepet etiketi ve büyük kömürle doğal; ölçüm §3 |
| 4 Ara | ajan (şef notu 3) | Bonus pozunda çan kolu omuz kürkünün altından kalkar, çan sağ boynuzun önünde; çan parıltısı Krampus'un arkasında, omuz dumanı yok | Şef tam boy karede kafada hare, omuzda beyaz leke ve ekran kenarında kesilen el gördü |

## 1. Tek cümlelik fikir
Tahta, Krampus'un dev kan kırmızısı hasır sepetinin ön yüzüdür; Krampus sepetin arkasından kenarın üstüne eğilir, pençesiyle tahtadaki
yanan kömürleri sepete atar ve kenara bağlı parşömen "yaramaz" etiketinin çarpanı her toplamada büyür.
Ortam: Krampus'un buz mağarası, çalınmış hediye yığınları. Palet: is siyahı + kan kırmızısı + kırağı mavisi + kor turuncusu.

## 2. Tahta ve yerleşim (1280×720, kit AW v3 "Mühür" barı altta, bar üstü ~628 px)
- Izgara 8 sütun × 6 satır, **kare hücre 72 px** → 576×432. Izgara x 352–928, y 178–610 (önerilen; `yerlestir` kabuğun serbest alanına
  göre ölçekler). Long Night 8×7: hücre 62 px'e iner ya da sepet 7. satır için alttan uzar (Aşama B karar verir; tahta ≥ %74 Y kalmalı).
- Çerçeve (sepet): yan duvar ~3% G, üst kenar (buz kırağılı rulo hasır + demir çember) y ~150–178, alt demir çember y 610–622; bar'a girmez.
- Kenarın ortasında parşömen **kapak etiketi** (çarpan göstergesi, ~%9 G), kırmızı mum mühürlü. Long Night'ta iki etiket (sol/sağ).
- Krampus: baş ve omuzlar kenarın arkasından yükselir, ortanın biraz sağında (baş x ~52–76%, y 0–22%). Omuzlar ve üst kollar **kenarın
  arkasında gizli**; yalnız önkollar kenarın üstünden gelir (kürk manşet dirseği örter). Sol eli (ekranda sağ) sağ üst köşeyi kavrar.
- Tahta zemini düz, çok koyu is siyahı (#1a1012), yalnız 7 soluk sütun derzi. Hücre kutusu yok.
- Logo sol üst ~%20 G: "KRAMPUS HAMPER", tombul kor kırmızısı harfler, üstünden kırağı damlar, K'dan kıvrık keçi boynuzu.
- Arka plan: parlak, bulanık kırağı mavisi buz mağarası, yumuşak sarkıtlar, kenarlarda karla yarı gömülü bulanık hediye yığınları
  (alttan kor ışığı). Barın altında mağara zemini sürer (siyah şerit yok).

## 3. Semboller, ödeme tablosu, özel semboller
Sanat kimlikleri (`art/k2/sym/*.png`) ↔ motor kimlikleri:
| Motor | Sanat | Ne | Renk |
|---|---|---|---|
| L1 | 10 | buz kaplı şeker "10" | camgöbeği |
| L2 | J | " | zehir yeşili |
| L3 | Q | " | mor |
| L4 | K | " | kan kırmızısı |
| L5 | A | " | altın |
| H5 | BIRCH | huş dalı demeti, mor kurdele | krem |
| H4 | GINGER | ısırılmış zencefilli kurabiye adam | karamel turuncusu |
| H3 | STOCKING | kırmızı keçe çorap, beyaz kürk | koyu kırmızı |
| H2 | GIFT | çalınmış hediye, altın fiyonk | zümrüt yeşili |
| H1 | SOLDIER | çatlak fındıkkıran asker, kopuk kol | kraliyet mavisi |
| S | BELL | pirinç inek çanı, "BONUS" kurdelesi | pirinç |
| C<v> | COAL / COAL_HOT / COAL_WHITE | yanan kömür, değeri üstünde kodla (≤2× turuncu çatlak, 3–10× mor, ≥25× beyaz-mavi) | — |
| X<t> | HAMPER | küçük hasır sepet, parşömen etiketinde ×t (kodla yazılır) | kan kırmızısı |
| — | TAG | kapak etiketi (boş yüz, rakam kodla) | parşömen |

Küme ödemesi (× bahis; 5, 6, 7, 8–9, 10–12, 13–16, 17–20, 21+ komşu):
| | 5 | 6 | 7 | 8–9 | 10–12 | 13–16 | 17–20 | 21+ |
|---|---|---|---|---|---|---|---|---|
| 10, J | 0,15 | 0,2 | 0,25 | 0,3 | 0,65 | 3,2 | 12,8 | 40 |
| Q, K | 0,15 | 0,25 | 0,3 | 0,4 | 0,8 | 4 | 16 | 48 |
| A | 0,25 | 0,3 | 0,4 | 0,55 | 0,95 | 4,8 | 19,2 | 64 |
| BIRCH | 0,3 | 0,4 | 0,55 | 0,8 | 1,3 | 8 | 32 | 96 |
| GINGER | 0,4 | 0,5 | 0,65 | 0,95 | 1,6 | 9,6 | 40 | 128 |
| STOCKING | 0,5 | 0,65 | 0,8 | 1,2 | 2 | 12 | 48 | 160 |
| GIFT | 0,65 | 0,8 | 0,95 | 1,6 | 2,4 | 16 | 80 | 240 |
| SOLDIER | 0,8 | 0,95 | 1,3 | 2 | 3,2 | 24 | 128 | 400 |
Kömür değerleri: 0,2 · 0,5 · 1 · 2 · 3 · 5 · 10 · 25 · 50 · 100× bahis. Sepet etiketleri: ×1 ×2 ×3 ×5 ×10 ×25 ×50 ×100 ×250 ×500.
Kömür ve sepet kümeye girmez, tumble'da gitmez, sütunuyla düşer. Çan yalnız açılış düşüşünde, sütun başına en çok bir.

## 4. Modlar (AW bonus düzeni) ve bonuslar
| Mod | Ad (oyunda) | Fiyat | Ne |
|---|---|---|---|
| base | Base game | 1× | |
| ante | **Naughty List** | 3× | aç/kapa; çan sık düşer (bonus ~5,7 kat sık) |
| lash | **One Lash** | 100× | aç/kapa, tek spin: açılışta tam 8 kömür + 1 sepet (zengin tablolar), toplama garantili; her alım öder (en az 3,8×) |
| night | **Krampusnacht** | 100× | 10 bedava spin, kapak etiketi ×1 |
| sleigh | **Black Sleigh** | 300× | 8 bedava spin, kapak etiketi ×10, daha sıcak kömürler |
| mystery | **Mystery Hamper** | 300× | aç/kapa; boş %25 / Krampusnacht %33 / Black Sleigh %34 / The Long Night %8 |
| (gizli) | **The Long Night** | satılmaz | 5+ çan ya da Mystery; 8×7, 10 spin, iki etiket ×3·×3, ödeme M1×M2; en az 300× |
3+ çan bedava spinde: +5 spin (bonus başına en çok 30). Taban: 3 çan Krampusnacht, 4 Black Sleigh, 5+ Long Night.
Mod adlarında sosyal yasak kelime yok. Mystery spininde 1. ve 2. sütunda her zaman 1'er çan; kalan sütunlar gerilimle döner.

## 5. Ekranda saniye saniye (normal hız; turbo ×0,5)
**Taban spin + The Hamper (ek bonus, toplayıcı):**
- 0,0 sn: spin; Krampus kenara eğilir, pençeleriyle kenarda trampet çalar. Sütunlar sırayla iner (0,08 sn ara).
- ~0,7 sn: kömür inişi: kömür hücreye "tok" diye oturur, çatlakları bir kez parlar, değer rakamı büyüyüp oturur (overshoot). Sepet inişi:
  hasır sepet sallanıp oturur, etiketi ×t sallanır. İkisi de tahtada **kalır** ve tumble'larda sütunla düşer.
- Kümeler: kazanan semboller kendi hikâyesiyle oynar (asker selam verip kolu düşer, kurabiye korkuyla titreyip kırılır, çorap şişip
  patlar, hediye fiyongu açılır, huş dalı şaklar; harfler buz çatlayıp kırılır), Krampus pençesiyle kümeyi sepete tıkar (kol hücreye
  uzanmaz; kenarın üstünden işaret/süpürme), sonra tumble.
- Tumble'lar bitince sepet + kömür varsa (taban spinlerin ~%8'i, §8): 0,0 tahta %35 kararır (kömür ve sepetler parlak kalır) → 0,2 Krampus
  önkolu kenarın üstünden geniş bir yayla süpürür → 0,3–0,9 her kömür sırayla (0,08 sn ara) kıvılcım iziyle sepete (sepet sembolüne)
  uçar, sayaç "Σ" toplar → 1,0 sepet etiketi(leri) yanar, "Σ × t" levhası çarpılır → 1,4 kazanç sayılır, Krampus kıkırdar.
  Kömür var ama sepet yoksa: kömürler spin sonunda söner (dumanla), ödeme yok (dürüst; "az kaldı" yazısı yok).
**Bonus girişi (Krampusnacht):** 3. çan iner → çanlar sallanıp çalar (0,6 sn) → Krampus doğrulur, sağ kolu omuzdan kalkar, dev çanı sağ boynuzunun önünde çalar,
  buz tavandan kırağı tozu döker (1,2 sn) → kitin bonus giriş kartı (spin sayısı sayarak) → kapak etiketi "x1" parlar.
**Bedava spin:** spin → kümeler/tumble → tahtadaki her sepet etiketini kapak etiketine "uçurur" (tagUp; etiket rakamı +t sayar, büyür)
  → kömür varsa her spin toplama: kömürler sepete uçar, ödeme = Σ × kapak etiketi → kapak etiketi +1 (her artışta perdesi yarım ton
  yükselen tını, etiket bir boy büyür; ×10, ×25, ×50, ×100 eşiklerinde renk değiştirir). Retrigger: "+5" sayacın üstünde, Krampus
  çanı sallar (≤ 1,5 sn).
**Black Sleigh:** giriş karesi kara kızak (Aşama B görseli); etiket ×10'dan başlar.
**The Long Night:** ekran mor-gece tonuna geçer, sepet 7. sıra için alttan uzar, kenarda iki etiket; toplama iki etiketin çarpımı
  (levhada "Σ × M1 × M2"). Spinler bitip toplam 300×'in altındaysa "ONE MORE NIGHT" ek spin (overtime) — kural sayfasında yazılı.
**One Lash:** Krampus huş dalını şaklatır, tahta tek düşüşte 8 kömür + 1 sepetle iner, kümeler, sonra büyük toplama.
**Mystery Hamper:** tek spin: 1. ve 2. sütunda birer çan iner, kalan sütunlar sırayla yavaşlar (karartma ≤ %35), sonuç düşen çan sayısı;
  ortada levha yok; sonra kitin bonus giriş kartı.

## 6. Maskot (Krampus) durumları ve olayları
Kesme parça kukla (mesh bükme yok): gövde+kayışlar, baş, alt çene, dil (3 zincir parça), iki göz kapağı, sol/sağ boynuz (sabit başa),
zincir (sarkaç), sol önkol+el (kenarı kavrar), sağ önkol+el (süpürme), kürk manşetler. **Omuz/dirsek kenarın arkasında**: önkol
parçasının dönme noktası kenarın altında kalır, manşet kenarın üstünde örter (kural 18).
| Durum | Hareket |
|---|---|
| idle | nefes (gövde ±1,5%), dil yavaş sallanır, zincir sarkaç (4 sn), 3–6 sn'de bir göz kırpma, bakış sağa-sola, pençe kenarda tıklar |
| spin | öne eğilir, kenarda pençe trampeti |
| anticipate (2 çan) | doğrulur, gözler büyür, iki eliyle kenarı sıkar, dil içeri |
| react_small (≥2×) | sırıtış, dil şaklatma, etiket sallanır |
| react_big | kahkaha, sepeti sarsar (tahta değil çerçeve titrer), zincir savrulur |
| collect | sağ önkol kenarın üstünden süpürür (uç açılar: −35° / +20°), sonra etikete tıklar |
| tagUp (bonus) | etikete pençe vurur, etiket büyür |
| bonus | çanı çalar (giriş karesi gibi) |
| sad / boş | burun kıvırır, kenara dirsek dayamaz (dirsek görünmez) |
Uç poz denetimi (Aşama B): collect yayı iki ucu, bonus çanı en yüksek, react_big sarsma ucu → tam boy kare, `eklem-denetim` aracı.

## 7. İlk 30 saniye
Normal hızda ~12 spin. Kömür açılış düşüşünde spinlerin %40'ında (`report.json` `hamperFeature.coalOnOpeningDropPct`), yani oyuncu
ilk 2–3 spinde kömür görür; tam toplama (The Hamper) taban spinlerin %8,0'ında (`collectInFirstSpinPct`, 1/12,5): ilk 30 saniyede
~%63 ihtimalle bir toplama. Kümeler spinlerin ~%65'inde öder (küçük). Gerçek sıklık; ilk spinler özel değildir.

## 8. Matematik özeti
Tam tablo `SEF-NOTLARI.md` "Matematik"; kaynak `math/report.json`. RTP her modda %96,22 (bant %96,15–96,30); maks. 25.000×
(base 1/9,68M, ante 1/1,41M, alımlarda 1/29k–1/49k); base std 22,05, isabet 1/1,54. Krampusnacht base'de 1/274, ante'de 1/46,6.
The Hamper (toplama) taban spinlerin %8,03'ü. Mystery Long Night en az 303× (fiyat altı %0).

## 9. Ses olayları listesi (Aşama B, ElevenLabs ≤ 4.000 kredi; sık olaya 3–5 çekim, eşzamanlı çalma sınırı — kural 19)
| Olay | Ses | Sıklık | Not |
|---|---|---|---|
| spin başlangıcı | hasır gıcırtısı + zincir şıngırtısı | her spin | 3 çekim |
| sütun inişi | buz üstüne tok vuruş | her spin ×8 | 4 çekim, perde merdiveni, eşzamanlı ≤2 |
| kömür inişi | kor "tısss-tok" (kısa, tıslama yok) | sık | 3 çekim; uzun tıslama yok (Vampire dersi) |
| sepet inişi | hasır sepet sallanma + etiket kağıt hışırtısı | orta | 3 çekim |
| çan inişi | inek çanı (1., 2., 3. çan perde yükselir) | nadir | 3 perde |
| 2 çan gerilimi | yükselen derin yaylı + uzak çan | nadir | `Ses().dur('anticipation', 0.08)` reveal/slam/skip'te |
| küme kazancı | sembole göre (buz kırılma, kurabiye çıtırtı, çorap pof, kurdele, asker tahta tık) | sık | sembol başına 2–3 |
| tumble | düşen hasır/buz şıkırtısı | sık | 3 çekim |
| toplama (Hamper) | pençe "vuuş" + her kömür için kıvılcım "fıt" (perde artar) + sepet "tok" | ~%8 | kömür sesi sınırı: en kısa aralık 60 ms |
| etiket artışı | parşömen + tını, her adımda yarım ton | bonusta her spin | birikim tınısı (SURUKLEYICILIK 2.11) |
| Krampus | kıkırdama, kahkaha, hırıltı, dil şaklatma (söz yok) | olaylara | 3–4 çekim her biri |
| bonus girişi | dev çan + koro "hah" + rüzgâr | nadir | |
| retrigger | çan çifti | nadir | |
| büyük kazanç | kitin kademesi + Krampus kahkahası | | |
| müzik | taban: karanlık Alp halk ezgisi (zil, tuba, çan), sakin; bonus: hızlı, davullu; Long Night: koro | | ortam döngüsünde 4 kHz üstü enerji ölç |

## 10. Aşama B'ye yapılacaklar
1. `node tools/kit-kur.js aw --ikinci yok` (kit 0.4.x hazırsa; `orkestra/KIT-0.4.0-HAZIR.md`); `game/oyun.js` MARKA/SLUG/AD, modlar (§4),
   `oyun.giris` 3 kart: The Hamper (kömür uçuşu), "3 BONUSES + MYSTERY", "MAX WIN 25,000×"; alım kartlarına hareketli görsel + One Lash'e
   "1 SPIN" rozeti, Mystery payları.
2. Sanat (görsel tavanı oyun toplamı 1,85 $; Aşama A 0,2844 $ harcadı): sepet çerçevesi (8×6 + 8×7 uzantısı), kapak etiketi (tek/çift),
   Krampus kesme parçaları (§6; kenar arkası omuz), arka plan katmanları (uzak buz duvarı, orta sarkıtlar, ön hediye yığınları; büyük yavaş
   hareket: sarkıtlardan düşen damla/kırağı tozu, 6–10 sn'de bir geçen kuzgun ya da yarasa, kor ışığının nefesi), logo, bonus giriş/Long Night/
   Black Sleigh geçiş görselleri, 3:4 ve 16:9 kapak katmanları (parlak arka plan + şeffaf ön plan). Semboller `art/k2/sym/*.png`'den
   (16 kesik), kazanç kareleri kodla.
3. Sahne: OLAY tablosu (`math/OLAYLAR.md`), kömür değer rakamları kitin boyalı rakamıyla, toplama uçuşu, etiket büyümesi, Long Night 7. sıra.
4. Ses (§9), `ses-cakisma.js` taban/mystery/mystery-slam/bonus/buyuk ihlalsiz.
5. Maskot uç poz denetimi (kural 18), checks, ui-olcum, kanıt, paket. Kurallar sayfası: maks. kazanç olasılığı, Long Night 300× tabanı
   (overtime), Mystery payları.
6. Arka plan Snow Shaker'dan ayrışsın: mağara, daha soğuk mor-is tonları (K2-PUAN §7 riski).

## 11. Aşama B'de kurulan (4 Aralık 2026)
- Yerleşim: sepet çerçevesi 290..990 × 30..624 (grup birimi), 8×6 ızgara hücre 77; Long Night 8×7 aynı çerçevede ikinci `Sahne.Tahta`
  (hücre 66). Krampus sepetin sağında, sol pençe sepetin sağ duvarında; logo solda üstte; dikeyde logo üstte.
- Semboller K2 sayfasından (16 kesik). Kömür (C1/C2/C3 kademe sanatı değerden: < 3×, 3×–24×, ≥ 25×) üzerinde kitin boyalı rakamıyla
  bahis katı ("0.2×", "25×"); sepet sembolü "×t", rengi etiket kademesine göre.
- Olay sahnesi (`game/sahne-oyun.js` `OLAY`): `reveal` (≥ 2 çan inince yavaş düşüş + beklenti sesi, düşüş bitince `anticipation` ve
  `antic_loop` 0,08 sn'de kapanır; `slam()`/`skip()` de kapatır), `clusterWin`, `tumble`, `tagUp` (etiket kapağa uçar), `collect`
  (Krampus süpürür → sepet etiketleri kapak etiketine → kömürler kor iziyle Σ sayacına → kapak çarpanı iner → para damgası; bonusta
  kapak +1), `spinEnd` (sepetsiz kömür söner), `fsTrigger` (Mystery'de çanlar sayılır, kapak etiketinde iris), `fsSpin`, `retrigger`,
  `overtime`, `floorTopUp`, `wincap`, `fsEnd`, `finalWin`.
- Oyunun kendi bonus girişi (`bonusGiris`) ve toplam sahnesi (`sayimSahnesi`): bonusa özel boyalı levha, boyalı ad ve sayı, ikinci
  Krampus kuklası `bonus` klibini zamanla pozlar (çan kolu omuz kürkünün altından kalkar, üç çan), hediye yığını göbeğin önünde.
- Yaşayan arka plan: kar yağışı (ambient yayıcı), kuzgun geçişi/konuşu (`Efekt.ortam.yasam`, 8–15 sn), kor parıltısı; ilk 30 sn'de
  1,2 sn'de Krampus tepkisi, 9 sn'de kuzgun.
- Kit 0.4.0: `oyun.giris` 3 kart (The Hamper / bonuslar / maks. kazanç), alım kartlarında `amblemKatman` hareketli amblemler, One Lash
  `etiket: '1 SPIN'`.
- Boşta hareket: mağara duvarlarında iki yavaş soğuk sis şeridi (arkada), barın çevresindeki koyu zeminde soluk sis (ön katman, yalnız
  tahtanın altındaki şerit); bar hariç hiç kıpırdamayan blok %8,4 (`node tools/kanit.js hareket`, `tools/hareket-bar.py`).
- Ses sınırlayıcı (`sesSinir`): aynı ses 100 ms'de en çok 2, 450 ms'de en çok 3 kez başlar (kademe/tumble fırtınası yok).
