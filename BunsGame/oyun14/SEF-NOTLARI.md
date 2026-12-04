# BG43 Peacock Limelight — şef notları (Aşama A, 4 Aralık 2026)

- Klasör: `asteraworks/BunsGame/oyun14`. Şablon `studio-kit/kits/sablon-oyun`'dan kopyalandı.
- `tools/ayar.json`: port 8980, marka buns, slug `peacock-limelight`. 8980–8989 boş bulundu. `kit-kur` çalıştırılmadı (Aşama B).
- Konsept: `orkestra/k1-4aralik/K1-SLOT.md` BG43-A. Sayılar yalnız `math/report.json` ve `math/validation.json`'dan.
- Tarayıcı kullanılmadı. Ses yok. Commit/push yok. Studio'ya dokunulmadı. `math/ayar.json` şablondan kalma, matematik onu okumaz.

## Kararlar (karar: ajan)
1. **WILD iki yoldan gelir:** 2–6. sütunlara kendiliğinden ×1 WILD düşer; her sütuna (1. dahil) yalnız **tüy** WILD gelir.
   Her WILD'ın kendi çarpanı vardır; hat kazancı = ödeme × hattaki WILD çarpanlarının çarpımı. Gerekçe: "küçük taban × büyük
   çarpan" ürün kuralı ve konseptin "iki ×5 tüy" örneği.
2. **Fan Spread (ek bonus, tür 6):** base ve Front Row'da spinlerin ~%9,5'i (konsept ~1/14 diyordu; imza olay ≥ %8 ve ödemeyen
   pay ≤ %30 hedefleri için biraz sıklaştırıldı). 3–8 tüy, ×1 (%72) / ×2 (%28). Sayı ve yer kendi tablosundan; sembollere bakmaz.
   verify oranı, tüy sayısını ve sütun dağılımını tabloya karşı ölçer.
3. **Final Bow 66× (konsept ~60×, "garanti 8 tüylü Fan Spread"):** 8 rastgele tüy her alımda fiyatın %20'sini garanti etmiyor.
   Bunun yerine kuyruk 2. ve 3. sütunu **WILD sütununa** çevirir (2. sütun ×2–×10, hiç ×1 değil; 3. sütun ×1–×25) + 2 tüy 4–6.
   sütunlara. 1. sütundaki sembol her hatta en az 3'lü öder: en küçük alım 25 × 0,35 × 2 = 17,5× ≥ 13,2× (fiyatın %20'si).
   ×25 3. sütun çarpanı Final Bow'da doğal 5.000×'e ulaşmak için.
4. **Fan Dance (3 spot, 10 spin):** düşen ve tüy WILD'ları yapışkan. Tüy spinlerin ~%30'unda (1–3). Altın tüy ×5 / ×10 / ×25 nadir;
   ×25 Fan Dance'te doğal 5.000×'e ulaşmak için eklendi (taban std ≤ 7,5 bütçesi içinde tutuldu).
5. **Grand Revue (4 spot, 10 spin; konsept 12):** her spinde 1–3 tüy, **Limelight** her tüyün çarpanı kadar artar, hiç düşmez,
   her kazancı çarpar. 12 spin ölçülmedi; 10 spin fiyatı ve kitap boyunu küçük tutuyor.
6. **Full Plumage (5+ spot, gizli, satılmaz; konsept "6 sütun gözü ×2–×10 ile başlar"):** açılışta 150× perde ödülü + her sütuna 1
   kalıcı ×1 tüy + Limelight ×1; her yeni tüy kalır ve Limelight'ı artırır. ×2–×10 açılış çarpanları base std'yi aşırı büyütüyordu;
   150× ödül Mystery'nin en üst sonucunun p10 ≥ 1,5 × fiyat kuralını garanti ediyor. Taban: Mystery fiyatının altında biterse
   `floor` olayıyla açıkça tamamlanır.
7. **Mystery Curtain:** paylar %60 Fan Dance / %32 Grand Revue / %8 Full Plumage, boş yok; 1. ve 2. sütunda spot her zaman. Rulet/kart yok.
8. **Front Row (ante 2×):** spot tablosu daha sık (bonus ~6 kat sık).
9. **Retrigger:** her bonusta 2+ spot = +3 spin, en çok 30. Büyüyen şey: Fan Dance yapışkan WILD, Grand Revue Limelight, Full
   Plumage ikisi birden (ORTAK-4aralik §24).
10. **Semboller:** 4 yüksek (kadeh, eldiven, gerdanlık, mikrofon). Konseptteki "sahne maskesi" çıkarıldı: 6×5 hatta 9 normal sembol
    yeterli, maske siluet olarak eldiven/gerdanlıkla yarışıyordu.
11. **K2:** v1 stil karesinde maskotun insan teni kolu/bacağı ve dekoltesi vardı; v2 kuş gövdesi, boğazlı korse, krem eldiven, altın
    kuş bacağıyla yeniden üretildi. Kapak v1 dekolteliydi; v2 tamamen kapalı. Fan Spread ve bonus giriş taslakları v1 maskotu taşıyor:
    yalnız kompozisyon örneği. K2 madde 4–5 (ton %43, ayrıntı 1,04) için yeniden üretmedim; oyunda arka plan ayrı ve sade katman olunca
    düzelir (bütçeyi Aşama B'ye bıraktım).

## Matematik (tam derleme, 4 Aralık 2026)
- Her modda RTP %96,69, maks. 5.000× doğal turla, taban std 6,81 (≤ 7,5; `math/oynaklik.json`), base isabet %43,2, base 5.000×
  1/6.698.380. Tablo ve bonus sayıları `TASARIM.md` §3. publish/ 212 MB.
- **Fiyatlar (karar: ajan):** base 1 · Front Row 2 · Final Bow 66 · Fan Dance 28 · Grand Revue 121 · Mystery Curtain 116.
  İlk tam derlemede Revue 120 (eğme −0,036) ve Mystery 114 (eğme −0,034) 0,03 tasarım hedefini aşıyordu. Fiyatlar 121/116'ya çekildi
  ve bu iki mod `node math/run.js --modes revue,mystery --merge` ile yeniden derlendi (eğme +0,003 / +0,006). `--merge`
  index.json'u güncellemediği için `publish/index.json` içindeki iki fiyat engine.js'ten yazıldı (başka alan değişmedi).
  Fiyat motor oyununu değiştirmez; Mystery fiyatı Full Plumage tabanını belirler ama ölçülen en küçük Full Plumage 156,7× > 116×,
  bu yüzden base/ante kitapları aynı kaldı (verify bütün modları yeni engine.js ile yeniden üretip karşılaştırır).
- Fan Dance doğal %98,32 (eğme −0,0265): 0,03'ün içinde, 28× bırakıldı (29× doğal ~%94,9 olurdu).
- Front Row doğal %99,09 (eğme −0,025): spot tablosu konsept sıklığında bırakıldı.
- Ağır koşuların hepsi `orkestra/sira.js` ile: `math/build.log`, `math/build-merge.log`, `math/verify.log`.

## Aşama B'nin bilmesi gerekenler
- Olaylar `math/OLAYLAR.md`, ekran akışı `TASARIM.md`, K2 puanı `art/k2/K2-PUAN.md`.
- Sanat istemleri `art/gen/istem/`. Kalan görsel bütçe 1,545 $ (Aşama A 0,3052 $).
- `math/run.js` ağır iştir, `node orkestra/sira.js` ile koşulur; sonra `node math/verify.js`, `node math/oynaklik.js`,
  `node studio-kit/orkestra/araclar/mystery-taban.js asteraworks/BunsGame/oyun14/publish 116`.
- Ölçüm araçları: `math/olc.js <mod> <n>` (hızlı doğal ölçüm), `math/kuyruk.js` (kuyruk dilimleri).

## Aşama B (4 Aralık 2026, ajan)
Kararlar (hepsi "karar: ajan", gerekçesiyle):
- **Tarayıcı işi tek REPL'de:** iki CDP yuvasını başka ajanların kalıcı REPL'leri tutuyordu, `dene.js` 20 dk kuyrukta kaldı. Bütün
  tarayıcı işleri `orkestra/sira.js bg43-repl` altında tek bir tarayıcı + sahte RGS (8987) tutan betikten koştu; alt araçlar bu
  yuvanın içinde `CDP_SLOTS=0` ile çalıştı (yuva sayısı artırılmadı). Ekran görüntüsü için gerçek saat (elle saatte kare siyah çıktı).
- **Maskot:** kuş bacakları (pullu, topuklu) kaldı, insan bacağı/dekolte yok; sol kol: v1.0.1 düzeltmesine bakın (aşağıda).
  Kuyruk Kukla'nın dışında kodla çizilir (tüy tüy açılır, tüyler kuyruk gözlerinden uçar); salıncak Kukla'nın dışında ayrı katman.
  Uzuvlar kostüm kenarının altından çıkar. `eklem-denetim` kırmızı 0, sarı 0.
- **Boşta kuyruk gösterisi:** 6 sn boşta kalınca kuyruk yarım açılıp kapanır, sonra 12 sn'de bir gösteri/preen sırayla. İlk 30 sn'de
  Fan Spread fikri spin olmadan da görünür (şef notu 4). Spin başlayınca gösteri hemen bırakılır.
- **Arka plan hareketi (şef notu 2 + ≤ %12 kuralı):** plaka yavaş nefes alır, 7 soluk büyük tüy salınır, 3 spot ışını süpürür,
  110 pul parıltısı yükselir, perdeler salınır ve üstlerinde ışık havuzları kayar, sahne zemininde iki takip spotu gezer, çerçeve
  sütunlarında iki parıltı tırmanır. Ölçüm: bar dışı en kötü 1 sn'de duran blok %29,6 → **%9,4**.
- **Tahta zemini koyu tavus mavisi-yeşili (`0x0d2632`):** oyun karesinde tek ton payı mor %47 idi (sınır %40). Mor oda + teal tahta
  şef notundaki "mor ve teal dengesi"ni verir.
- **Ses:** ORTAK kural 30 (≤ 2.700 kredi). ElevenLabs yalnız kimlik olaylarına (kuyruk, tüy, maskot sesi, kazanç, perde, bonus
  kartı) ve iki müziğe; makara, iniş, sayım, gerilim, mücevher/eldiven/mikrofon sembolleri kodla sentez (`ses/kaynak/sentez.py`).
  Ortam sesi (`amb_cabaret`) iki kez "faint" reddedildi, kaldırıldı: müzik ve sahne hareketi yeterli.
  Olay başına `character` ayarları (eldiven/kolye parlak, kuyruk/tüy pek tepeli) `ses/kaynak/build-istem.py` içinde yorumlu.
  `feather_stick` hedefi −20 dB (tepeli çekimler arasında seviye farkı 5,9 dB → kırmızı idi).
- **Gerilim döngüsü makaradan makaraya kesilmez:** tahta her yavaşlayan makarada `anticipation_end` + `anticipation` gönderiyordu,
  döngü 3 kez söndürülüp yeniden başlıyordu (`ses-cakisma` ihlali). Şimdi döngü sürer, her makarada biraz hızlanır; ziller
  yalnız son makarada çalar. Tüy yağmurunda saplanma sesi en çok 140 ms'de bir (100 ms'de 3 başlama ihlali).
- **Sentez çekimleri birbirine fazla benziyordu** (`ses-denetim` log-mel > 0,97): `reel_stop` ve `land_letter` çekimleri farklı keçe
  bandı, tahta topuk tıkırtısı ve çift fiske ile ayrıldı (`sentez.py`).
- **Kurallar [27]:** Fan Dance ve Grand Revue açıklamasına fiyat eklendi (`checks.js inceleme` FAIL idi).
- Sonuçlar: `checks.js` 173/0 FAIL · `ui-olcum` 820/0 · `kanit.js` 6/6 · `eklem` kırmızı 0 · `ses-denetim` kırmızı 0 ·
  `ses-cakisma` ihlal 0 · bar dışı duran blok %8,2 · tahta+çerçeve %80,9 Y · GPU 89,9 / 70,4 kare/sn · tek ton en çok %31.
  Harcama: görsel 1,0935 $ (B payı 0,788), ses 2.197 / 2.700 kredi. Paket `release/v1.0.0/`, not `release/v1.0.0/YUKLEME-TR.md`.

## v1.0.1 — sol kol düzeltmesi (şef notu, 4 Ara)
- **Sorun:** yelpazesiz sol kolun omzu (-110, -330) boanın ortasında, üst kol tümüyle boanın altındaydı; ön kol (z 5,5, gövdenin
  arkası) bel hizasında boanın altından çıkıyordu: omuzsuz, çok uzun, kopuk görünen kol (Pachinko "kol kopuk", kural 18).
  `eklem-denetim` pivot boanın altında gizli olduğu için kırmızı saymadı.
- **Karar: ajan** — yeni görsel üretilmedi (0 $), mevcut parçalar yeniden kuruldu (`tools/maskot-uret.js`):
  omuz pivotu kolye hizasında boanın sol-üstüne (-150, -385); üst kol 60° dışarı açılıp boanın sol kenarının altından çıkar,
  dirsek topuzu boanın dışında görünür; kol 0,9 ölçek (doğal boy); ön kol -101° ile gövdenin önünde (z 7), el kalçanın biraz
  altında, kucak/kalça üstünde durur. Klip açıları (onL/ustL) değişmedi: hepsi yeni dinlenmeye göre göreli. Sağ kola dokunulmadı.
- `eklem-denetim`: 84 poz, kırmızı 0, sarı 1 (`govde>uylN` spin/anticipate/react_small'da 18°): uyluğun kendisi değişmedi; el
  artık kalçanın önünde durduğu için uyluğun görünen çıkış çizgisi kısalıyor (ölçüm etkisi). Tam boy karelerde bacak bağlı.
- Şef tabakası: `07-maskot-dinlenme` + her klibin sol kol uç pozu tam boy `08-kol-<klip>` (k.poz, 10 klip) → `qa/SEF-TABAKA.jpg`.
- Paket `release/v1.0.1/` (checks 173/0, kanit 6/6, ui-olcum 820/0 değişmedi, ses kırmızı 0); not `release/v1.0.1/YUKLEME-TR.md`.
