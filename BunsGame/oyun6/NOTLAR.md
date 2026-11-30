# Eye Owe You (BG6) — çalışma notları

## v0.2.0 (30 Kasım 2026): Engine Support Issue'ları (bakiye, sosyal mod) + 28 Kasım değişiklikleri (Mystery kartsız)
Kaynak `orkestra/ORTAK-30kasim.md`, `ORTAK-28kasim-ek.md`, BASLA §9.1; kararlar `SEF-NOTLARI.md` (30 Kasım). Para: 0 $, 0 kredi.
**Matematik değişmedi**: `engine.js` = `game/engine.js` (SHA-256 39d892aa…), `publish/` ve `release/v0.2.0/math/` v0.1.0 ile bayt bayt aynı.
- **Kit ui-core 0.2.2 → 0.2.6** (`node tools/kit-kur.js buns --ikinci yok`; Buns 3.2.2; sahne/ses/rgs 10 dosya tazelendi): bakiye ve bahis USD 2 ondalık
  (aşağı kesik), kazançlar tam; 0.2.3 bonus kartında spin sayısı sayar; 0.2.4 sayım ara değerleri; 0.2.5 BET = mod fiyatı + tam ekran karartma;
  0.2.6 `Kabuk.sosyalTara`.
- **Mystery kartsız** (`game/sahne-oyun.js`): fişler yüzü açık iner (eski ters iniş + çevirme silindi), 2 fiş ekrandayken 3.–5. makara kitin beklenti
  kuralıyla yavaşlar, sonra `bonusSay` fişleri sütun sırasıyla 1…n numaralı damgayla sayar (`#n` etiketi: krem disk + mürekkep halka + boyalı rakam,
  yükselen `mystery_flip`, sonda `mystery_reveal`), kepenk, kitin bonus giriş kartı. `hooks.mystery` yok. Yayın tablosunun 113.351 Mystery turu
  motorla oynatıldı: açılıştaki fiş sayısı her turda sonuçla aynı (betik: oturum scratchpad'i `eoy-mystery-tara.js`; sonuç SEF-NOTLARI).
- **Sosyal mod** (`game/oyun.js`): her metnin elle yazılmış sosyal ikizi (`ikiz`, `kurallar(social)`); gizli bonus "Settled in Full", Cash Roll →
  "Coin Roll"; oyun nesnesinde gizli mod kimliği `paid` → `full` (`KABUK_TUR`, motor/matematik aynı). Mystery kuralı sayıyı anlatır (3/4/5).
- **Testler** (`tools/checks.js`): `mystery` baştan (3/4/5 fiş: kart yok, tahtadaki fiş = ekranda sayılan = sonuç = bonus kartı, 3.–5. makarada
  beklenti), yeni `sosyal` (oyun nesnesi + boşta/alım/her onay/kurallar/bonus giriş ve toplam kartı/replay DOM'u, kitin en yeni yasak listesiyle;
  `Kabuk.sosyalTara` XGC ve XSC; `$` yok, bakiye GC/SC), `social` XGC + sosyalTara, `tur` bakiye kit sürümüne göre (0.2.6: `$1,000.50` kesik) +
  BET `$0.10`. `tools/kareler.js mystery` (3 sonuç × 5 kare) ve `sosyal` (XGC kazanç karesi).
- Kanıt: `orkestra/kanit30/BG-eoy-mystery-{3,4,5}.jpg`, `BG-eoy-sosyal-xgc.jpg`, `BG-eoy-sosyal.json`; `qa/checks/sosyal.json`.

## Matematik (26 Kasım 2026, matematik ajanı)

### Durum
- `engine.js` (kök) = `game/engine.js` (bayt bayt aynı; `run.js` ve `verify.js` karşılaştırır). UMD: Node'da `require`, tarayıcıda
  `window.EyeOweEngine`. `playRound(mode, id)` deterministik. Modlar: `base` 1× · `ante` 2× · `offer` 100× · `iou` 50× · `tag` 150× ·
  `mystery` 200×. Paid in Full'un modu yok (gizli).
- Tam üretim yapıldı: `publish/` (index.json + 6 lookUpTable + 6 books, toplam 228 MB, 1.257.797 kitap), `math/report.json`,
  `game/demo-pack.js` (yayın dağılımından örneklenmiş kimlikler, `BUNS_PACK`).
- `node math/verify.js` → **"All checks passed."** (`math/validation.json`, günlük `math/log/verify.log`).
- `node math/bozuk-test.js` → 4.200 temiz tur geçer, bilerek bozulmuş 22 kitabın 22'si yakalanır.
- Olay sözleşmesi `math/EVENTS.md`; örnek tur kimlikleri `math/ornek-turlar.json` (`node math/ornekler.js` yayın tablolarından seçer).
- Kurallar ve bütün kararlar `TASARIM.md` §1 ve §5.

### Sonuç tablosu (`math/report.json`)
| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Doğal RTP | Eğme λ | Std. sapma (bahis) |
|---|---:|---:|---:|---:|---:|---:|---:|
| base | 1× | %96,69 | %65,80 | 3.378.554'te 1 (702 doğal tur) | %96,46 | 0,0021 | 7,70 |
| ante (Extra Tickets) | 2× | %96,69 | %65,87 | 861.474'te 1 (724) | %96,48 | 0,0030 | 15,37 |
| offer (Final Offer) | 100× | %96,69 | %100 (en düşük 16×) | 6.094'te 1 (977) | %96,55 | 0,0023 | 185,1 |
| iou (I.O.U. Spins) | 50× | %96,69 | %100 | 1.029.638'de 1 (6) | %96,90 | −0,0073 | 52,7 |
| tag (Tag Sale) | 150× | %96,69 | %100 | 154.428'de 1 (25) | %96,41 | 0,0122 | 130,5 |
| mystery (Mystery Ticket) | 200× | %96,69 | %100 | 237'de 1 (942) | %96,63 | 0,0010 | 497,9 |

- Risk (yerel taklit): P(≥5.000×) en yüksek Mystery'de **%0,42** (sıkı sınır %1); tavan 5.000× olduğu için P(≥10.000×) = 0.
  ETL>40× en çok 0,28 (sınır 0,8), CVaR/fiyat en çok 47 (sınır 700). Resmi formüller tam yayınlanmadı; bunlar tahmindir.
- Mystery payları yayın ağırlıklarında tam %48 / %34 / %18.
- Ana oyun bileşimi, oturum eğrileri ve ×250+ sıklıkları `TASARIM.md` §5 "Volatilite"de.

### Ne ölçüldü (ve nasıl)
- Hat sayısı (20'ye karşı 40), mercek alanı (20 hücreye karşı 12), Tag Sale'de toplam/çarpım, Final Offer'da tek/çift WILD makara,
  I.O.U. spin sayısı, ekspertiz tablosu ve ödeme tablosu seçenekleri: `math/olc.js` (doğal turlar), `math/tablo.js` (analitik ortalama
  ve std. sapma: değer tahtadan bağımsız olduğu için momentlerden), `math/kuyruk.js` (kuyruk taraması: I.O.U. 4 M tur, Tag Sale 3 M tur),
  `math/oturum-dogal.js` (ayar sırasında doğal oturum eğrisi). Sonuçlar ve seçimler `TASARIM.md` §1.
- Tam üretimde: her modun RTP'si tam sayı tablodan, isabet, maks. kazanç sıklığı, bonus dağılımları (ortalama, çeyrekler), bonussuz
  spin bileşimi, ×25 / ×100 / ×250+ etiketinin görünme ve ödeme sıklığı, 100×+ kazançlarda çarpanın payı (%95,7), 1.000 spinlik 20.000
  oturumun medyan bakiye eğrisi ve iflas oranı (100 ve 200 bahis; ante için 200 ve 400).
- `verify.js`: dosya biçimi, CSV–kitap eşleşmesi ve sırası, **her turun olaylardan bağımsız kural kopyasıyla yeniden oynatılması**
  (`math/verify_rules.js`), katman payları, ağırlıkların doğal sıklık × eğmeden yeniden kurulması, kuyruk aramasının örnekle denetimi,
  dürüstlük (×25+ etiketi kazanan ve kaybeden spinlerde tablodaki sıklıkta; mercek üç makarada eşit), Final Offer'da sıfır ödeme
  olmaması, P(≥5.000×) ≤ %1, ana oyunda maks. kazanç 10 milyonda 1'den sık, modlar arası RTP farkı ≤ %0,1.

### Ne ölçülmedi / denenmedi
- Gerçek Studio yüklemesi ve Studio'nun kendi risk sınıfları (yereldeki risk formülleri tahmin; şablon sınıfı Studio'da görülecek).
- Ön yüz yok: olayların sahnede oynatılması, `demo-pack.js` ile önizleme, RGS akışı denenmedi (sahne ajanının işi).
- Daha düşük volatilite seçenekleri (ör. ana oyunda ×250+ etiketini 2.000 spinde 1'e indirmek, gizli bonusu seyreltmek) hesapla
  tahmin edildi (std. sapma ~6,5), **üretilip ölçülmedi**. Bugünkü sonuç "orta-düşük": std. sapma 7,70; 100 bahisle 1.000 spinde
  iflas %66,7 (Ishtar's Gate 9,98 / %76,7).
- Ekspertiz tablosu ağırlıklarının toplamı bonuslarda tam 10.000 değil (I.O.U. 9.996, Tag Sale 10.020, Paid in Full 10.060):
  kurallar ekranındaki yüzdeler iki ondalığa yuvarlanmış olur (§5'te yazan değerler). Motor tabloyu olduğu gibi kullanır.
- Ana oyunun 702 doğal maks. kazanç turunun 694'ü Paid in Full, 5'i Tag Sale, 2'si I.O.U. Spins, **1'i bonussuz spin** (9 M turluk
  aramada tek tur). Sıklığın (3,38 M'de 1) ~%60'ı Paid in Full'dan, ~%38'i o tek bonussuz turdan gelir: bu pay istatistik olarak zayıf.
  Yalnız Paid in Full sayılırsa 5,6 M'de 1; 10 M'de 1 sınırı iki hesapla da sağlanıyor.
- Ante için 1,25× / 1,5× gibi kesirli fiyatlar denenmedi (hat tam sayı fiyat varsayıyor); 2×'te I.O.U. Spins 49 spinde 1 gelir.
- Para birimi/bahis basamağı uyumu (en küçük hat ödemesi 0,08×: 0,10 bahiste 0,008) yalnızca hesapla kontrol edildi.

### Yeniden üretim
```
copy engine.js game\engine.js                                   (motor değiştiyse)
node ..\..\..\orkestra\sira.js BG6-mat -- node math/run.js       (tam üretim, ~22 dk; publish/, report.json, game/demo-pack.js)
node ..\..\..\orkestra\sira.js BG6-mat -- node math/verify.js    (~3 dk; "All checks passed.")
node math/ornekler.js                                           (math/ornek-turlar.json)
node math/bozuk-test.js
node math/run.js --no-books --scale 0.35 --workers 3            (hızlı deneme, ~3 dk; publish/'e dokunmaz, report.partial.json yazar)
```
- Motor değişirse her şey yeniden derlenir (kimlik → tur eşlemesi değişir). `publish/` elle düzenlenmez.
- Örnekleme: katmanlı kimlikler (`STEP` = 10.000.000: bonussuz / 3 fiş / 4 fiş / 5 fiş; Mystery'de üç sonuç), kuyruk araması
  (ör. ana oyunda 9 M bonussuz tur oynanır, 50×+ olanlar yayınlanır), tek λ ile üstel eğme (|λ| ≤ 0,0122; tasarım hedefi 0,03).
- Kararlar (hepsi `TASARIM.md` §1'de gerekçesiyle): mercek 1–3. makara, 40 hat, düz ödeme tablosu, Tag Sale toplam, Final Offer çift
  WILD makara ve ×5–×500, bonuslar 10 spin, fiyatlar 2 / 100 / 50 / 150 / 200×, Mystery %48 / %34 / %18, WILD beşlisi ödemesi yok.

## Ses (26 Kasım 2026, ses ajanı; devralınan iş + devam turu)

**Sesleri kimse dinlemedi**; yalnızca ölçüldü. Dinleme sayfası `game/assets/ses/denetim/dinle.html`. Olay sözleşmesi `ses/OLAYLAR.md`.

### Durum
- Paket `game/assets/ses/` (manifest format 2, `brand: buns`): 63 olay, 170 çekim + 2 müzik (base, bonus; `hidden` = bonus takma adı).
  mp3 2,56 MB + webm 2,10 MB. `ses-denetim.py`: **SARI, kırmızı 0**, sarı 15 bulgu (aşağıda).
- Kredi: 4.250 / 5.000 (defter `tools/ses-harcama.jsonl`). Önceki ajan 2.335 (183 çekim), bu tur 1.915 (91 efekt çekimi 655 + iki müzik 1.260).
- Devralınan: `ses/kaynak/istem.json` (63 olay), `ses/OLAYLAR.md`, 183 ham çekim, yarım kalmış master (manifest yazılmamıştı). Müzik yoktu.
- Bu tur: reddedilen çekimler için yeni istem cümleleri (üç tur), iki müzik, bütün paketin master'ı, denetim, kanıt.
  Eski istem `ses/kaynak/istem.v1.json`. Ham çekimlerin %46'sı ilk turda, %59'u ikinci turda kapıdan döndü (sessiz, tiz, ya da sivri tek tık).

### Kararlar
- karar: ajan (ses) — "too peaky" (gövdesiz sivri vuruş) diye reddedilen ama temiz olan kart/damga/tık çekimleri çöpe gitmedi: o olayın
  master hedefi rolün varsayılanından kısık yazıldı ve çekimler `ham/ret/`'ten geri alındı (yeniden para harcamadan 35 çekim kurtuldu).
  Hedefler `ses/OLAYLAR.md` sonundaki karar notunda. Fiş inişleri (−19 / −17 / −15) ve damga serisi (−17 / −16 / −13) bilerek kademeli.
- karar: ajan (ses) — `count_tick` rolü `win` → `reel` (yazar kasa tuşu bir vuruş; `win` rolünün 4 dB sınırlayıcısıyla üç çekimi de reddedildi).
- karar: ajan (ses) — `land_wild` marka kapısı merkez frekansı 6.500 → 7.500 Hz (neon cızırtısı doğası gereği parlak; TASARIM §7 öyle istiyor).
- karar: ajan (ses) — `anticipation` döngüsü −25 dB hedef + `duck: [3, 0.7]` (tik tak döngüsü sivri, −16'ya çıkamıyordu; denetimde kırmızıydı).
  Ortam döngüleri −30 dB (−24'e tepe sınırı yüzünden çıkamıyorlardı). Kulakla ayarlanmadı.
- karar: ajan (ses) — `lens_slide` 2. çekimi elendi (enerjinin %91'i tek frekansta, bip gibi); olayda 3 çekim kaldı.
- Gizli bonus (Paid in Full) için ayrı müzik **üretilmedi** (kredi): `music.hidden` = `bonus`.
- Müzik döngüleri master'ın bulduğu tam ölçülerden: base 14 ölçü 35,4 sn (istenen 46 sn), bonus 13 ölçü 25,5 sn; bonusun döngü
  benzerliği 0,64 (düşük; denetim dikişi kırmızı ya da sarı görmedi, ama kulakla bakılmadı).
- Seyrek büyük olaylar 1–2 çekimle kaldı (`sig_iou`, `bigwin_2`, `bigwin_max` 1; bonus giriş/çıkış, kepenk, imzalar 2): rolleri `big`/`voice`,
  denetim bunları sık saymıyor. Kredi bitmesin diye ikinci çekimleri üretilmedi.

### Denetimin sarıları (kırmızı yok)
- `lens_slide_2` (eski 3. çekim): vuruş 90. ms'de (sarı eşik 60 ms). Çekmece kayması önce kayar sonra vurur; master vuruşa kırptığı hâli bu.
- `land_ring`: çekim süreleri 0,10–0,47 sn. Biri kısa "tok", biri yuvarlanıp duran yüzük; olay aynı, karakter farklı. Bırakıldı.
- `land_wild`: 1. çekim hedefin 4,2 dB altında, çekimler arası fark 4,2 dB. Sivri cızırtı çekimi tepe sınırına dayanıyor (−2 dBFS).
- `scatter_land_1`: 1. çekim hedefin 4,2 dB altında, süreler 0,07–0,46 sn, seviye farkı 3,2 dB. Üç damga çekimi de sivri; kısık hedefe rağmen biri dayanıyor.
- `scatter_land_2`: 3. çekim (mp3) hedefin 4,4 dB altında (webm sınırda). Sivri damga.
- `anticipation_end`: vuruş sayıları 3/1/1 (ilk çekim trampet rulosu + vuruş, diğerleri tek vuruş). Altı davul istemi sessiz geldi; kalan iki tek vuruş başka nesne (tokmak, kitap).
- `count_end`: 3. çekim hedefin 4,4 dB altında (çekmece + zil, sivri).
- `padlock`: iki çekim hedefin 4,0–4,7 dB altında, seviye farkı 3,3 dB. Seyrek (bonus girişinde bir kez); kilit tıkı sivri.
- `retrigger`: çekimler arası seviye farkı 3,6 dB.
- Hepsinin ortak nedeni: kısa, sivri nesne sesleri tepe sınırından ötürü hedefe çıkamıyor; master ve denetim bunu "kısık" görüyor.
  Motorun oda yankısı ve gövde katmanı oyunda bunları dolgunlaştırır (kit README §6), ama bu oyunda ölçülmedi.

### Ölçülmedi / denenmedi
- Hiçbir ses kulakla dinlenmedi. Denetim yanlış sesi (ör. "yüzük" diye ördek) yakalayamaz.
- Paket `Ses.kur` ile oyuna bağlanmadı, tarayıcıda çözülüp çalınmadı (`test/ses-test.js` bu kopyada koşulmadı: sahne bağlantısı yok).
- Müzik döngü dikişleri yalnızca denetimle ölçüldü.

### Yeniden üretim
```
node <kit>/ses/araclar/ses-uret.js --istem ses/kaynak/istem.json --defter tools/ses-harcama.jsonl --tavan 5000 --oran 10 --kuru
node ../../../orkestra/sira.js BG6-ses-master -- python <kit>/ses/araclar/ses-master.py --istem ses/kaynak/istem.json --cikti game/assets/ses [olay ...]
node ../../../orkestra/sira.js BG6-ses-muzik -- python <kit>/ses/araclar/ses-master.py --istem ses/kaynak/istem.json --cikti game/assets/ses --muzik
node ../../../orkestra/sira.js BG6-ses-denetim -- python <kit>/ses/araclar/ses-denetim.py game/assets/ses
```
Defter bu oyunda `tools/ses-harcama.jsonl` (aracın varsayılanı `ses/kaynak/ses-harcama.jsonl`; `--defter` verilmezse tavan sıfırdan sayılır).

## Birleştirme (26 Kasım 2026, birleştirme ajanı)

Oyun **oynanır**: şablonun A yolu (kits/sablon-oyun/OKU.md) izlendi; motor, `math/`, `publish/`, sanat, anim tanımları ve ses paketi
**değişmedi** (engine.js = game/engine.js, `math/validation.json` motor karması tutuyor; `checks kurulum` ölçüyor). Görsel/ses üretimi yok: **0 $, 0 kredi**.

### Ne bağlandı
- `tools/`: şablon araçları kopyalandı; `ayar.json` tek marka (`buns`), port 8630 (sahte RGS 8630, checks 8632, ui-olcum 8633, kanit 8634–8635,
  `kareler.js` 8635). `node tools/kit-kur.js buns --ikinci yok` → `game/ui/` (ui-core 0.2.1 + Buns v3), `game/sahne/`, `game/ses/`, `game/rgs/`.
  Uyarlamalar: `ortak.js` (`kimlikBul` → `E.strataFor`, paket `BUNS_PACK`), `checks.js`, `kanit.js` (tanımlar `game/anim/`).
- `game/index.html`: şablon yükleme sırası, tek marka; `window.Motor = EyeOweEngine`, `window.OYUN_PAKET = BUNS_PACK` takma adları.
- `game/oyun.js`: modlar (base, Extra Tickets aç/kapa, Final Offer aç/kapa, I.O.U. Spins al, Tag Sale al, Mystery Ticket aç/kapa, Paid in Full `gizli`),
  RTP ve maks. kazanç `math/report.json`'dan (demo-pack), ekspertiz yüzdeleri motorun `T.valueW` tablolarından; Mystery kartı paylar
  `T.mystery.p` (%48 / %34 / %18); kurallar (hat, ekspertiz, üç bonus, Final Offer, Mystery, Extra Tickets, mod RTP listesi); social (stake.us)
  metinleri yasak sözcükler süzülerek (gizli bonus orada "Settled in Full"). Kart/kurallar görselleri atlaslardan kırpıldı (`game/assets/art/kart/`, üretim yok).
- `game/sahne-oyun.js`: arka sahne (duvar + tezgâh + aynalı uzantılar + düz dolgu, 7 sahne kuklası), vitrin bloğu (maskot arka → tahta → çerçeve →
  burun/parmak → büyüteç → lup kolu), OLAY tablosu (reveal, win, ledger, fsTrigger, fsSpin, retrigger, wincap, fsEnd, finalWin; `tools/ses-adlar.js`
  motorun yazdığı her olay tipinin işleyicisi var mı diye bakar), fiyat etiketinin tutara uçuşu (6b-6: taban tutar → ip kopar → etiket uçar → damga
  → tutar boyalı rakamla sayar), I.O.U. pusulaları fiş miline (ödenince lupa geri, ödenmeyen borç bonus sonunda uçup gider), Tag Sale etiketleri
  (X1, kademe boyası `k.boya`), Paid in Full (açık kasa, defter tabelası sayar, 2×2 lup, kanlı göz, `gizli` müzik, kızıl ton), Mystery (mor ton,
  açgözlü maskot, fişler ters iner ve sırayla çevrilir, kabuğun Mystery kartı), Final Offer (`teklif` lup), kepenk geçişi (giriş ve çıkış),
  büyük kazanç (yazar kasa çekmecesi, banknot yağmuru, para çeşmesi, ışın, lamba/tabela sarsıntısı, maskot çöküşü; kabuğun BIG/MEGA/EPIC kartı),
  15 sn boşta uyuklama, göze dokununca dürtülme. Yaşam: tavan vantilatörü gölgesi (bütün arka sahne), vitrin camında gezen yansıma, pirinç rayda
  parlama, lamba konisinde toz, ara sıra geçen arabanın farları + kuklaların kendi döngüleri.
- Ses: `Ses.kur` (Buns arayüz paketi + oyunun paketi), `Sahne.sfx` → `SahneOyun.sesSuz` (makara başına tek iniş sesi, spin başına sembol türü
  başına tek `win_*`, beklenti döngüsü, `tag_flip`/`ogre_pain` perdeleri), kabuk anları → `bigwin_1/2/3/max`, `bonus_enter`, `total_receipt`,
  `mystery_reveal`. Müzik base ↔ bonus ↔ gizli, ortam `amb_shop` ↔ `amb_rain`. **Eksik ad kontrolü:** `node tools/ses-adlar.js`
  (anim tanımlarındaki 96 sfx olayı + sahnenin `SESLER` listesi + tahta + kabuk eşlemesi = 77 ad, eksik 0; manifestte kullanılmayan olay yok).
- Dikey: `yerlestir` 9:16'da blok tam genişlik, baş kırpılmaz, logo üstte ortada, neon/lamba başın iki yanında üst bantta, yazar kasa / fiş mili /
  kasa küçültülmüş hâlde tezgâhta.
- `tools/kareler.js` (yeni): kanıt kareleri motorla bulunmuş kimliklerle (`orkestra/kanit/BG6-oyun-*.jpg`).

### Doğrulanan (sayılarla)
- `node tools/checks.js` tam koşu (hızlı mod, sahneHiz 6): **107 kontrol, 0 hata** (`qa/checks/checks.json`, 22 grup; yeni gruplar klip, tag, mystery,
  gizli, offer; `boyut` 720×1280 ve 390×844'te dikey düzeni de ölçer).
- `klip`: 9 ödeyen sembol + WILD + BONUS'un her biri oyunda kendi `land` ve `win` klibini oynadı (ör. L1 77/30, H2 12/1, W 46/32, S 10/3); X1, X2 de.
- 16:9: tahta + çerçeve %69,1 Y, baş + vitrin bloğu **%83,6 Y**, yatay merkez 639,5 px.
- `node tools/kanit.js hareket`: 4 sn'de hiç kıpırdamayan blok **%2,8** (ilk ölçüm %19,1 idi; vantilatör gölgesi bütün arka sahneye alındı).
  Kare süresi başsız tarayıcıda ortalama 16,8 ms (59,7 fps, en kötü 29,7 ms).
- `node tools/kanit.js denetim maskot gecis`: klip denetimi ihlal 0, 16 maskot durumu oyunun içinde tam boy çekildi ve bakıldı (kopuk uzuv, yüzü
  kapatan nesne, çerçeve arkasına düşen parça, ekran dışına taşan kulak yok; 16:9'da başın tepesi tasarım gereği kırpık).
- `node tools/ui-olcum.js`: Buns barı 10 boyut **820 kontrol, 0 hata**.
- `node tools/ses-denetim.js`: oyun paketi 170 dosya **sarı, kırmızı 0**; arayüz paketi 37 dosya sarı, kırmızı 0.
- Replay: kabuğun replay kartı (6 satır) + URL ile tekrar (`replay=true&game=eye-owe-you&mode=base&event=<motorla bulunan>`), cüzdan çağrısı yok (checks `replay`).
- Kontrol sayfası `orkestra/kanit/BG6-oyun.jpg` (14 kare: boşta, spin, kazanç, büyük kazanç, bonus girişi, I.O.U., Mystery, gizli, Final Offer,
  Tag Sale, alım menüsü, replay, 720×1280, 390×844).

### Kararlar
- karar: ajan — 16:9'da "tahta + çerçeve ≥ %80 Y" tutmuyor (%69,1): baş tahtanın üstünde durduğu için tahta büyürse baş kesilir. K4 düzeni
  (şefin kabul ettiği, SEF-NOTLARI "vitrin + baş bloğu ≥ %84") korundu; blok %83,6 (barın kapladığı alt şeritle).
- karar: ajan — Final Offer halkası ölçek 2,4 bırakıldı: 1280×720'de 1:1 bakıldı, kontur net. 1920×1080'de bakılmadı.
- karar: ajan — kepenk kitin `perde` geçişiyle değil kendi `TilingSprite`'ıyla (perde dokuyu tek parça gerer, kepenk dokusu 363 px).
- karar: ajan — büyüteç (camın içinde 1,2× hücre) yalnızca 1×1 lupta ve makaralar dururken; 2×2 ve Final Offer'da yok.
- karar: ajan — büyük kazanç kartı kitinki (BIG WIN / MEGA / EPIC); oyunun BIG DEAL / HUGE DEAL / DAYLIGHT ROBBERY boyalı başlıkları karta
  verilemiyor (kit isteği yazıldı). Eşikler 20 / 50 / 150×.
- karar: ajan — kazanç izi kitin varsayılanı yerine mürekkep fırça çizgisi (`izYap`), bütün hatlar birlikte (TASARIM'daki "3'ten fazlası 250 ms arayla" yok).

### Eksik / bilinen sorunlar (bitirme turu için)
- **Hiçbir ses kulakla dinlenmedi**; testler `mute=1` ile koştu, Ses motorunun tarayıcıda çözüp çalması bu oyunda denenmedi.
- Görünür pencerede / GPU'da kare hızı, gerçek telefon, Safari/Firefox denenmedi. Testler hızlı modda; `hizli=0` tam süre yalnızca `buyuk` grubunda.
- `kanit serit` ve `kanit olcum` koşulmadı (anim ajanının şeritleri `qa/anim-serit`'te).
- Paid in Full kanlı gözü `rig.parts[goz_kanli].hide` ile açıyor (tek maskot kuklası; kitte yöntem yok).
- Dikey düzende yazar kasa / kasa / fiş mili çok küçük (tezgâhta yer az); I.O.U. sayacı fiş milinin altında küçük kalıyor. 390×844'te bakıldı, okunuyor ama sönük.
- Bonus giriş kartı görselleri (fiş mili, etiket yelpazesi, açık kasa) parçalardan kırpma; bonusa özel resim üretilmedi.
- Başsız sürücü sayfa yüklendikten sonraki ilk boyut değişikliğini düşürüyor (`Emulation.setDeviceMetricsOverride`); şablonun `boyut` grubu bu yüzden
  ilk boyutu eski boyutta ölçüyordu (geçiyordu ama boştu). `checks boyut` önce bir boş boyutlama yapıyor (kit isteği yazıldı).
- Kitler başka ajanlarca değişiyor: `checks kurulum` kopyaları kitle karşılaştırır; bitirme turu `node tools/kit-kur.js buns --ikinci yok` ile tazelemeli.

## Bitirme (26 Kasım 2026, bitirme ajanı)

Oyun **paketlendi**: `release/v0.1.0/` (ön yüz 521 dosya 9,0 MB, matematik 13 dosya 238,4 MB, mağaza 6 dosya 6,2 MB; zip'ler 7,8 / 220,9 / 6,2 MB).
Studio'ya yükleme ve incelemeye gönderme **yok**. Motor, `math/`, `publish/`, sanat, anim tanımları, ses paketi **değişmedi**; motorda hata bulunmadı.
Görsel ve ses üretimi yok: **0 $, 0 kredi** (oyunun toplam defteri: görsel 1,663 $ / 12 çağrı, ses 4.250 kredi; ikisi de önceki ajanların).

### Yapılan
- `node tools/kit-kur.js buns --ikinci yok`: kitler tazelendi (ui-core 0.2.1 + Buns 3.2.0, sahne/ses/rgs 10 dosya). Oyun kit kopyalarına elle yazmamıştı
  (`KITLER.json` 10/10 ve `ui/SURUM.json` 95/95 karma tuttu).
- Etiket boyası artık yalnızca kitin `Kukla.boya` yolu (eski `rig.parts` yaması silindi). Kanlı göz (`goz_kanli`, `hide: true`) için kitte yol yok:
  `boya({ alpha })` gizli parçayı açamıyor, `hide` yaması kaldı (kit isteği yazıldı). Çerçeveyi `araya` ile kuklanın arasına almak gerekmedi:
  maskot üç ayrı kukla (arka / ön / lup), sıra kukla katmanlarıyla kurulu (karar: ajan, değişiklik riskli ve gereksiz).
- Dikey: boş yükseklik artık %30 tabela bandına, %70 tahtanın altındaki tezgâha (`diz`); 720×1280'de yazar kasa / fiş mili / kasa barın arkasına
  düşmüyor, 390×844'te belirgin büyüdü.
- `tools/kareler.js`: yeni `alt-sent` karesi (0,10 bahiste motorla bulunan kimlikler: kazanç 21, büyük kazanç 9994, bonus 10000000; replay) ve
  `bosta`'da tahta geometrisi (`qa/kanit/geometri.json`).
- `tools/ses-tarayici.js` (yeni): oyunu sessiz parametresi olmadan açar (tarayıcı `--mute-audio`), kazanç turu + I.O.U. bonusu oynatır, `Ses._debug()`.
- `tools/checks.js`: `boyut` grubu sahnenin yönü (`SahneOyun.durum.port`) gelmeden ölçmüyor (yarım uygulanan boyutta sayfa o boyutta yeniden açılır;
  ilk tam koşuda 720×1280 ve 390×844 bu yüzden yatay ölçülüp FAIL vermişti); `acilis` kurallar sayfasını açıp her resmin yüklendiğini denetler.
  **Bulunan gerçek hata:** kurallar/ödeme tablosunun 11 sembol kartı (`assets/art/kart/sym-*.webp`, `oyun.js` önekle kuruyor) hiçbir testte
  yüklenmediği için paketleyicinin `unused` listesindeydi; pakette kurallar sayfası kırık resim gösterecekti. Kontrolle birlikte sunulan listesine girdi.
- `tools/package-release.py`: kanıt tazelik kapısı `game/anim/*.json`'a, mağaza klasörü `store/`'a bakıyor.

### Doğrulanan (sayılarla)
- `node tools/checks.js` tam, gerçek sahne: **108 kontrol, 0 hata** (22 grup, 156 sn).
- `node tools/ui-olcum.js buns`: 10 boyut **820 kontrol, 0 hata**.
- `node tools/kanit.js` (hepsi): denetim, şerit (26), maskot (16 durum), geçiş (12 kare), hareket, ölçüm **hepsi geçti**. Hareket: 4 sn'de hiç kıpırdamayan blok
  **%2,8** (≤ %12). K5 ölçümü kırmızı bayrak 0.
- `node tools/ses-denetim.js`: oyun paketi 170 dosya sarı, arayüz 37 dosya sarı, **kırmızı 0**. `node tools/ses-adlar.js`: 77 ad, eksik 0; 9 motor olayının işleyicisi var.
- `node tools/ses-tarayici.js`: AudioContext `running`, 74 olaydan 46'sı iki turda çaldı, 170 çekim çözüldü, yüklenemeyen 0; müzik base çalıyor, base + bonus çözüldü.
- Alt-sent (0,10 bahis, `qa/kanit/alt-sent.json`): bar kazancı **$0.045**, büyük kazanç kartı **$2.925**, bonus toplam kartı **$3.065**, replay kartı Total Win **$0.045**
  (hepsi RGS tutarıyla aynı). **Bakiye kesiliyor:** RGS 999,945 → barda `$999.94` (kitin `money.format`, oyun değiştiremez; kit isteği, karar şefte).
- Kare süresi başsız tarayıcıda ort. 16,7 ms (59,9 fps, p95 20,7, en kötü 30).
- K6 (`orkestra/kanit/BG6-k6-kiyas.jpg`, `qa/kanit/k6-olcum.json`): tahta Y %69,0 (ref. %74–80), sembol kaplaması %49 (ref. %42–52), koyu %5,7 (ref. %2,8–19,6),
  canlı %53,5 (ref. %13–24), tek ton %32 (ref. %36–48), zemin ayrıntı oranı 0,67 (ref. 0,42–0,76), boşta hareket eden ekran %64 (Uppercut+Phantom medyanı %3,5).

### Kararlar
- karar: ajan — arka planın doygunluğu (canlı %53,5, ref. ~%20) düşürülmedi: GORSEL-KURALLAR §6 (canlı ≥ %12, koyu ≤ %15, tek ton ≤ %40) tutuyor ve K2 karesi şefçe kabul edildi.
- karar: ajan — tahta + çerçeve %69 Y; maskot tahtaya yapışık olduğu için §6-2 "tahta + çerçeve (+ ona yapışık maskot) ≥ %80" baş + vitrin bloğuyla %83,6.
- karar: ajan — boşta hareket (%64) kısılmadı: görev "durağan blok ≤ %12" istiyor; oyun kitabının "Uppercut/Phantom sakin" bulgusu ile çelişiyor, şefe bırakıldı.
- karar: ajan — mağaza görselleri yazısız bırakıldı (Studio kutucuk başlığını kendi editöründe yazar, 16:9 kapak yazı taşımaz; BUNSGAME.md). Katmanlar `_arka.jpg` + `_on.png`.

### Doğrulanmayan / denenmeyen
- Sesler kulakla dinlenmedi (motorun çaldığı ölçüldü, duyulan ses değil). Gerçek telefon, Safari/Firefox, görünür pencerede/GPU'da kare hızı denenmedi.
- Davranış testleri hızlı modda; tam süre yalnızca büyük kazanç ve alt-sent karelerinde.
- Büyük kazanç kartı hâlâ kitin BIG/MEGA/EPIC başlığı (oyunun boyalı BIG DEAL / HUGE DEAL / DAYLIGHT ROBBERY başlıkları `unused`).
- Mystery'de maks. kazanç 237'de bir (`math/report.json`); matematik değişmez, bilgi olarak.

## Son paket (26 Kasım 2026, son-paket ajanı)

- Kit kopyaları elle yazılmamış: `game/KITLER.json` 10/10, `game/ui/SURUM.json` 95/95 SHA-256 tuttu. Sonra `node tools/kit-kur.js buns --ikinci yok`:
  ui-core **0.2.2** + Buns **3.2.1** (95 dosya), sahne/ses/rgs 10 dosya (tam bakiye `rgs/money.js`, `kukla.js` boya `goster`, `cdp.js` boyut düzeltmesi kitte).
- **Bakiye tam** (şef kararı 26 Kas): 0,10 bahiste alt-sent turundan sonra bar `$999.945` (RGS 999,945); büyük kazançtan sonra `$1,002.825`, bonustan sonra
  `$1,002.965`; kartlar `$2.925` / `$3.065`, replay Total Win `$0.045` (`qa/kanit/alt-sent.json`, kare `orkestra/kanit/BG6-oyun-altsent.jpg`, bakıldı).
  `checks tur`'a "sub-cent balance shown in full in the bar" kontrolü eklendi (ölçülen $1,000.505). `tools/kareler.js alt-sent` artık tur sonu bakiyesini de yazar.
- Kanlı göz: `rig.parts[goz_kanli].hide` yaması silindi → `M.arka.boya('goz_kanli', { goster: paid ? true : null })` (kit `Kukla.boya`). `checks gizli`: göz Paid in Full'da
  görünür, tabana dönünce gizli (iki yeni kontrol, `visible` ile; gizlilik kitte `alpha` değil `visible`).
- Kit kabuğu sayım bitince `sayimBitti` → `ui_count_end` çalıyor, arayüz paketinde yok (`checks kurulum` ses kablolaması FAIL) → `game/oyun.js` eşlemesi
  `sayimBitti: 'count_end'` (oyunun yazar kasa zili, tier big/mega/epic/max → 2/3/4/4). karar: ajan (0 kredi; yeni ses üretilmedi).
- `checks boyut`'un geçici yolu (yüklemeden sonra boş boyutlama + yarım boyutta sayfayı yeniden açma) yeni `cdp.js` ile değiştirilmeden çalıştı (5 boyut geçti).
- Koşular: `node tools/checks.js` tam **111 kontrol, 0 hata** (195 sn); `node tools/ui-olcum.js buns` **820/820** (10 boyut); `node tools/kanit.js maskot` geçti (kapı
  sahne-oyun.js'ten yeni kanıt istiyordu; diğer parçalar eski kayıtla yeşil); `ses-denetim` koşulmadı (ses dosyası değişmedi, kapı istemedi).
- Paket: `--kuru` yeşil, 521 dosya, 20 `unused` (öncekiyle aynı liste, okundu) → `release/v0.1.0/` eskisi silinip yeniden yazıldı: frontend zip 7.785.727 B (9,0 MB açık),
  math zip 220.901.700 B (238,4 MB), store-art zip 6.160.495 B; klasör 468 MB. Zip içinde yeni money.js, `boya('goz_kanli'` var, `gk.hide` yok. Studio'ya yükleme yok.
- Açık: büyük kazanç kartına oyunun boyalı kademe başlıkları (`oyun.basliklar`, kit 0.2.2 destekliyor) bağlanmadı; replay ekranında bar bakiyesi `$0.00` (kit);
  `BG6-oyun.jpg` kontrol sayfası eski alt-sent karesini içeriyor (yeniden basılmadı). Eski `BG6-oyun-alt-sent.jpg` (kesik bakiye) silindi.
