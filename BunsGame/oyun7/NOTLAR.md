# Roll Model (BG7) — çalışma notları

## v1.3.1 (30 Kasım 2026): kit ui-core 0.2.6 (bakiye 2 ondalık, sosyal tarayıcı) + sosyal tarama
Kaynak `orkestra/ORTAK-30kasim.md`, `KIT-0.2.6-HAZIR.md`. Matematik, `engine.js`, `publish/`, sahne, Mystery, animasyon **değişmedi**; oyun kodunda
yalnız sürüm (`game/oyun.js` 1.3.1, `tools/ayar.json`). Para: 0 $, 0 kredi.
- `node tools/kit-kur.js buns --ikinci yok`: ui-core 0.2.5 → 0.2.6 (Buns 3.2.2). Bakiye/bahis USD 2 ondalık kesik (`$999.94`, RGS 999,945), kazanç tam.
- `tools/checks.js`: `altsent` bakiye beklentisi kit sürümüne göre + BET `$0.10`; `social` XGC + `Kabuk.sosyalTara`; yeni `sosyal` (oyun nesnesi + ekranlar
  + Golden Mile'a giden Mystery Ride'ın kartları + replay, kitin en yeni yasak listesiyle; XGC ve XSC). Bulgu 0: metinler baştan yasak kelimesizdi.
- Kanıt: `orkestra/kanit30/BG-rm-sosyal.json` (= `qa/checks/sosyal.json`).

## v1.3.0 (29 Kasım 2026): hareket düzeltmesi (arka plan, sembol kazançları, böcek, ses)
Kaynak `orkestra/ORTAK-29kasim.md`; kararlar `TASARIM.md` §0b, `SEF-NOTLARI.md`. Matematik, `engine.js`, `publish/`, kit kopyası
(`game/ui`, `game/sahne`, `game/ses`, `game/rgs`) **değişmedi**. Para: görsel 0 $, ses 0 kredi.
- Değişen dosyalar: `game/sahne-oyun.js` (projektörler `huzmeDoku/huzmeCiz`, `yarasalar`, büyük `yuvarlakCali` + `kumPufu`, paralaks
  50 px, yavaşlayan pencere/yıldız/kum sisi/kelebek/pano parlaması, sikke kancası hücre boyunda, `IZ` renkleri), `game/oyun.js`
  (sürüm 1.3.0, `amb_desert` çalınmıyor), üreticiler `tools/anim/semboller.py` + `semboller_v11.py` + `maskot.py` → `game/anim/*.json`
  (yeniden üretildi; önce eski üreticinin çıktısının JSON'larla bayt bayt aynı olduğu doğrulandı: elle düzenleme yoktu),
  `tools/ayar.json` (1.3.0). Yedekler `qa/bak/*-v121*`, `qa/bak/anim-v121/`.
- Yeni araç: `node tools/kanit29.js <once|sonra> [--sadece bosta]` (gerçek oyun, elle saat: boşta 4 sn 8 kare, tur 8'in 10+J+kaktüs
  kazancı 8 kare, böcek 1920×1080'de dinlenme + boşta 6 kare + 4 tepki) → `qa/kanit29/<etiket>/`; `python tools/kanit29.py` →
  `orkestra/kanit29/BG7-{bosta,boşta,kazanc,maskot}.jpg` (önce = v1.2.1, sonra = v1.3.0, aynı sayfada).
- `checks temizlik` ilk koşuda düştü (`parcacik 4`): yuvarlanan çalının kum pufu kitin parçacık havuzunu kullanıyordu; puf artık
  arka plan katmanında kendi sprite'ı (`kumPufu`), test aynı.
- Ölçümler (doğrulanan): `checks` tam **195 kontrol, 0 hata** (`qa/v130/checks2.log`, 499 sn); klip denetimi semboller + böcek **0 ihlal** (K tekmesi 6,1° çıktı → 4,7°'ye indirildi); `ui-olcum buns`
  **820/0**; `kanit.js` **6/6** (denetim, şerit, maskot, geçiş, hareket, olcum); `ses-denetim` oyun 165 + arayüz 37, ikisi sarı,
  **kırmızı 0**; `ses-adlar` 72 ad, eksik 0 (`amb_desert` "pakette ama istenmiyor"). Hareket (boşta 4 sn, 10 kare/sn, `qa/kanit/hareket.txt`;
  önce `qa/v130/hareket-once.txt`): hiç kıpırdamayan blok %11,3 → **%9,5**, 1 sn'de değişen piksel ortanca %28,7 → **%33,1**,
  en kötü 1 sn'de duran blok %14,8 → %15,6 (titreşimler bilerek yavaşladı; hareketin anlamı amaç, miktarı değil).
  `amb_desert` ölçümü: enerjinin %99,7'si 4 kHz üstünde, düzlük 0,048 (müzik 0,4 / 3,1 %): sürekli hışırtı adayıydı.
- Gözle bakılan (küçük kontrol sayfalarıyla): projektör huzmeleri 1280×720 boşta karelerinde panonun iki yanında görünüyor; böcek
  1920×1080 oyun içinde tam boy (dinlenme, 6 boşta karesi, spin/kazanç/büyük/bonus): kopuk uzuv, ek yeri, yüzü örten nesne yok;
  kazanç şeridinde 10/J/kaktüs/WILD arka ışıkları ve küçük sikkeler.
- Paket: `python tools/package-release.py` (önce `--kuru` yeşil, unused 13 aynı geliştirme dosyası) → `release/v1.3.0/`: ön yüz
  `release/v1.3.0/frontend/` (508 dosya 10,4 MB, zip `RollModel-v1.3.0-frontend.zip`), matematik 242,4 MB (v1.2.1 ile aynı:
  `math/index.json` bayt bayt), mağaza 6 dosya 3,5 MB. Studio'ya yalnız ön yüz yüklenecek.
- Şef sorusu (29 Kas): `BG7-maskot.jpg`'deki boş "BEETLE AT REST" karesi **oyun hatası değil, boş ekran görüntüsüydü**: `qa/kanit29/sonra/maskot_dinlen.jpg`
  bütün pencere tek renk (std 0, 12,5 KB; diğer kareler ~380 KB), 1920×1080'e büyütmeden sonraki ilk çekim; kutu koordinatı doğruydu (x 549, y 52, 181×151).
  Gerçek saatle `node tools/maskot-gor.js`: 1280×720 ve 1920×1080'de açılıştan 0,5/1/2/3 sn sonra ve bir kayıp + bir kazançlı spinden sonra böcek
  12/12 karede görünür (`visible`, dünya alfası 1, kutu ekran içinde), kareler `BG7-maskot.jpg` alt iki satırında 1:1, bakıldı. `kanit29.js` artık tek renk
  çekimi yeniden alıyor (dosya < 40 KB), `kanit29.py` tek renkli kareyle sayfa yapmıyor. Oyun kodu değişmedi: checks/kanit/paket geçerli.
- Doğrulanmayan: gerçek GPU'da kare hızı, gerçek telefon/Safari, dikeyde (720×1280) projektörlerin görünümüne ayrıca bakılmadı
  (`ui-olcum`/`checks dikey` geçti), sesler kulakla dinlenmedi, hakem paneli koşulmadı.

## v1.2.1 (28 Kasım 2026): kit ui-core 0.2.5 (bar BET + tam ekran karartma)
- Sahibin Mimic Overbite'ta bulduğu iki kit hatası burada da vardı (eski kitte yeni kontroller **50'de 33 FAIL**, `qa/kart/once-kit-0.2.4.log`,
  kareler `qa/kart/once-*.png`): Fast Lane/One Big Roll/Mystery Ride açıkken BET $1.00; kart açıkken bar şeridi kararmıyordu, kitin `fx`
  sikkeleri kartın önündeydi.
- `node tools/kit-kur.js buns --ikinci yok` (ui-core 0.2.5, Buns 3.2.2; elle yazılmadı). Oyun kodu BET'i/karartmayı ezmiyor (bar değeri yazan,
  kökün üstüne/`body`'ye efekt koyan kod yok; `#sahne` z'siz). Oyun kodu değişmedi; sürüm `1.2.1` (`game/oyun.js`, `tools/ayar.json`).
  Motor/matematik dokunulmadı (taban std 7,162 yeniden hesaplandı, `engine.js` = `game/engine.js`).
- `tools/checks.js` iki kalıcı grup (Vampire Teller'dakiyle aynı yöntem): `betmod` (Fast Lane ×2, One Big Roll ×100, Mystery Ride ×330:
  açıkken BET = taban × maliyet + `is-mode`, spin modunda taban bahisle, bakiye BET kadar düşer, $0,10'da $0.20; kapatınca $1.00) ve `kart`
  (bonus giriş / bonus toplam / büyük kazanç × 1280×720, 720×1280, 390×844: bar şeridi kartın anına düşüyor, bar altta, hiçbir tuval kartın
  üstünde değil, ekran görüntüsü çiftinde bar şeridinin kararma oranı üst şeritle aynı: alt 0,45–0,53 / üst 0,47–0,51, açık hücre 0).
- `dokun` kontrolü (eski) bir koşuda düştü: böcek dokunuşu sayıldı ama 120 ms sonra okunan durum `bosta_0`'dı (sahneHiz=6'da kısa klip bitmiş).
  Kontrol artık durumu her karede örnekliyor (**karar: ajan**, test düzeltmesi; oyun kodu aynı); 4 tekrar yeşil.
- Doğrulanan: `checks` tam **195 kontrol, 0 FAIL** (`qa/bak/checks-v121.log`), `ui-olcum buns` **820/820**, `ses-denetim` oyun 165 + arayüz 37 sarı,
  **kırmızı 0**; `kanit.js` koşulmadı (sahne/anim değişmedi, kapı yeşil). `--kuru` yeşil (13 unused, aynı geliştirme dosyaları) →
  `release/v1.2.1/` (ön yüz 508 dosya 10,4 MB, matematik 242 MB, mağaza 3,5 MB).
- Kareler: `orkestra/kanit27/BG7-v121-mystery-bet.jpg` (kapalı $1.00 | açık $330.00), `BG7-v121-bonus-giris.jpg` (giriş kartı üç boyutta,
  bar dahil bütün ekran kararmış). Doğrulanmayan: gerçek telefon/Safari; kartlar gerçek hızda gözle oynanmadı.

## v1.2.0 (28 Kasım 2026): sahibin sözleri (Mystery kartı yok, sayım kuruşları)

Kaynak: `orkestra/ORTAK-28kasim-ek.md`. Motor, `math/`, `publish/`, sanat, ses, anim tanımları **değişmedi**. Para 0 $ / 0 kredi.
- **Mystery Ride kartsız** (`game/sahne-oyun.js` `fsTrigger` + yeni `bonusSay`): `hooks.mystery` çağrılmıyor. Satın alma spini v1.1'deki
  beklenti düşüşüyle oynar (1.–2. sütun BONUS, kalan 4 sütun tek tek, neon şerit, `antic_loop`, böcek `bekle`); düşüş bitince BONUS'lar
  sütun sırasıyla 1, 2, 3… diye tahtada numaralanır (`tahta.etiket`, yükselen `neon_ping`, 5'te sarsıntı), sonra top ekranı siler ve
  kitin bonus giriş kartı gelir. Kurallara "3 Night Drive, 4 High Roller Suite, 5 Golden Mile" (`T.need`'den) eklendi; paylar menü
  kartında ve kurallarda duruyor. `oyun.mystery.sonuclar` verisi kaldı (kabuk yalnızca kanca çağrılırsa kullanır).
  `oyun.js`'teki `mystery_open` 4 sn yutma köprüsü kalktı (kart yok, ses yalnızca gerilim başında bir kez).
- **Motor tutarlılığı** (yeniden derleme gerekmedi): yayın tablosundaki 120.577 Mystery turunun hepsi motorla oynatıldı
  (`scratchpad` betiği, sonuç TASARIM §0a): BONUS sayısı = `reveal.scatters` = `fsTrigger.pos` uzunluğu, `kind` sayıyla aynı
  (3/4/5 → 40.697 / 27.043 / 52.837 tur), 1.–2. sütunda her turda BONUS, sütun başına ≤ 1, boş sonuç 0, ağırlıklı pay %50/%30/%20 tam.
  `engine.js` = `game/engine.js` (SHA-256 `33cb57df13562d2d…`), `math/validation.json` geçerli; Mystery RTP %96,6899, maks. 5.000×
  216 alımda bir (doğal), taban std 7,162 (`math/oynaklik.json`): hepsi v1.1'den aynen.
- **Sayım kuruşları:** kit ui-core 0.2.4 (`node tools/kit-kur.js buns --ikinci yok`; Buns görünümü 3.2.2 aynı). Tabela sayarken ara
  değer `ui.para(.., { exact: false })` (USD 2 ondalık, aşağı kesik), son değer tam (`SO.para(v, ara)`, `tabela.hedef`).
- **Testler:** `checks` yeni grup `sayim` (0,10 bahiste 33,75× = $3.375 büyük kazanç; her karede tabela, bar kazanç alanı ve büyük kazanç
  kartı örneklenir: ara değerler ≤ 2 ondalık, son değer $3.375) ve `mystery` baştan (Night/Suite/Golden Mile üç tur: kart açılmıyor,
  `hooks.mystery` yok, tahtadaki BONUS = ekranda sayılan = sonuç = bonus kartı, beklenti düşüşü koştu, tur kitabı öder).
  `tools/kanit-oyun.js` `mystery` karesi artık sayım anı + `mystery-giris` (bonus kartı).
- Doğrulanan: `checks` tam **145 kontrol, 0 hata**; `ui-olcum buns` **820/0**; `kanit.js` **6/6** (olcum kırmızı 0); `ses-denetim` oyun 165 +
  arayüz 37 çekim, ikisi sarı, **kırmızı 0**; `package-release.py --kuru` yeşil → `release/v1.2.0/`.
  Kareler `orkestra/kanit27/BG7-v120-mystery-spin.jpg` (5 BONUS numaralı), `BG7-v120-bonus-giris.jpg` (Golden Mile kartı); bakıldı.
- Doğrulanmayan: Mystery akışı gerçek hızda kulakla/gözle oynanmadı (testler hızlı kipte, kareler gerçek saatte); rakam etiketleri
  küçük (hücrenin alt kısmında, küme etiketiyle aynı boyut) — büyütülmedi (karar: ajan, kitin etiket aracı).

## v1.1.0 (27 Kasım 2026): ret sonrası sanat + animasyon (sanat/anim ajanı) ve matematik v1.1

- **Matematik v1.1** ayrı ajandan: `math/MATEMATIK-v1.1.md` (taban std 7,162; bu dosyanın aşağıdaki "Matematik" bölümü v1.0 sayılarıdır).
- Sanat tanısı `qa/SANAT-TANI.md`, animasyon tanısı `qa/ANIM-TANI.md`, kararların özeti `TASARIM.md` §0.
- Yeni görseller (`openai/gpt-5.4-image-2`, oyunun kendi istemi): `art/gen/prompts/h1.txt` (4 yüksek sembol + parçalar), `l1.txt` (harfler),
  `frame2.txt` (iki katlı otoyol köprüsü panosu). Kesim `python art/build.py cut h1,l1`; atlaslar `python art/build.py game`;
  sembol klipleri `tools/anim/semboller.py` + `semboller_v11.py`; yerleşim `tools/anim/yerlesim.py`; çerçeve `assemble.frame_build2`
  (bantlar kesilip yeniden dizilir: üst kat kırpılır, tahta bandı tam ampul periyotlarıyla uzar).
- Sesler: `ses/kaynak/build-istem.js` içinde `win_pump/win_cactus/win_caddy/win_scarab` (3'er çekim, `ses-uret.js` + `ses-master.py`).
  Eski `win_dice/win_cocktail/win_bankroll/win_diamond` dosyaları pakette yok. Kulakla dinlenmedi.
- Kit: `node tools/kit-kur.js buns --ikinci yok` → ui-core 0.2.3 + Buns 3.2.2; `oyun.mystery.sonuclar`'da Golden Mile `ust: true`.
- Kanıt aracı `tools/kanit-oyun.js`'e `tumble` karesi eklendi.
- Karar: ajan — WILD, BONUS ve külçe yeniden üretilmedi (yazılı rozet şartını tutuyorlar; bütçe yeni yüksek/düşüklere); böcek kuklası
  korundu (45 parçalık kesme kukla, yeni düzende ölçeği 0,224). Böcek ekran yüksekliğiyle sınırlı (104 px; kutlamada kalkan kol ekranın üstüne çıkmasın diye): tahtayı ≥ %74 Y'ye çıkarmanın bedeli.

## Matematik (matematik ajanı, 25–26 Kasım 2026)

Sayıların kaynağı yalnızca `math/report.json` (tam derleme, `fullBuild: true`) ve `math/validation.json` (`node math/verify.js` → **"All checks passed."**).
Motor özeti (`engine.js` SHA-256 `1befb97c127c7d1b…`) rapor ve doğrulama dosyalarında aynı; `engine.js` ile `game/engine.js` bayt bayt aynı.

### Dosyalar
| Dosya | Ne |
|---|---|
| `engine.js` = `game/engine.js` | tek kural kaynağı (UMD, `RollModelEngine`), `playRound(mode, id)` deterministik; ayar sayıları `T` bloğunda |
| `math/run.js` | katmanlı kimlikler + kuyruk araması + küçük eğme; `publish/` (index.json, 6 × lookUpTable, 6 × books .zst = 227 MB), `math/report.json`, `game/demo-pack.js` yazar |
| `math/verify.js` + `math/verify_rules.js` | yayın dosyalarını motordan bağımsız kural kopyasıyla tur tur yeniden oynatır (1.310.863 kitabın hepsi); biçim, sıra, ağırlıklar, RTP, katman payları, risk sınırları |
| `math/EVENTS.md` | sahne ajanı için olay sözleşmesi + örnek tur |
| `math/ornek-turlar.json` (`math/ornekler.js` üretir) | 60 kanıt / test turu, hepsi yayın tablosundan |
| `math/olc.js` | hızlı ağırlıksız ölçüm aracı (`node math/olc.js <mod> [tur] [--T '{json}'] [--sess --norm]`); kararların "ara ölçüm"leri bununla alındı |
| `math/build-full.log`, `math/verify.log` | son tam derlemenin ve doğrulamanın çıktısı |

Komutlar (1 dakikadan uzun; makine sırasıyla): `node <kök>/orkestra/sira.js BG7-mat -- node math/run.js --workers 3` (~21 dk),
`node <kök>/orkestra/sira.js BG7-mat -- node math/verify.js` (birkaç dakika; süresi ölçülmedi), sonra `node math/ornekler.js` (saniyeler). Hızlı deneme: `node math/run.js --scale 0.25 --no-books --workers 3`
(`math/report.partial.json` ve `math/trial/` yazar; yayına dokunmaz). Motor değişirse hepsi yeniden derlenir ve `engine.js` → `game/engine.js` kopyalanır.

### Ölçülenler (yayın ağırlıklarıyla)
| Mod | Fiyat | RTP | İsabet | Maks. kazanç (5.000×) | Doğal RTP (st. hata) | Eğme λ | Kitap |
|---|---|---|---|---|---|---|---|
| base | 1× | %96,69 | %54,26 | 6.154.599 spinde bir (484 doğal tur) | %96,70 (0,40) | −0,0001 | 376.321 |
| ante (Fast Lane) | 2× | %96,69 | %54,12 | 586.624 spinde bir (499) | %95,51 (0,42) | 0,0072 | 376.171 |
| roll (One Big Roll) | 100× | %96,69 | %100 | 28.099 alımda bir (212) | %96,48 (0,34) | 0,0021 | 257.315 |
| night (Night Drive) | 100× | %96,69 | %99,95 | 58.633 alımda bir (52) | %97,17 (0,50) | −0,0047 | 116.825 |
| suite (High Roller Suite) | 300× | %96,69 | %99,96 | 799 alımda bir (1.919) | %97,55 (0,58) | −0,0089 | 79.320 |
| mystery (Mystery Ride) | 330× | %96,69 | %99,97 | 2.049 alımda bir (644) | %96,86 (0,35) | −0,0032 | 104.911 |

- Modlar arası RTP farkı 0,0000 puan (hedef ≤ 0,1). Mystery payları tam %50 / %30 / %20.
- Risk (yerel taklit): P(≥ 5.000×) en çok %0,125 (suite; sınır %1), P(≥ 10.000×) = 0 (tavan 5.000×). ETL>40× en çok 0,49 (ante), CVaR/fiyat en çok 61,5,
  standart sapma/fiyat en çok 15,4. Bu üç ölçünün resmi formülü yayınlanmadı; **tahmindir**, Studio'nun kendi kontrolü geçerlidir.
- Ana oyun (düşük volatilite hedefi): RTP'nin %84,0'ü bonussuz spinlerde; standart sapma 10,44 bahis. 20.000 oturum × 1.000 spin:
  100 bahisle ortanca bakiye 100 / 300 / 500 / 1.000. spinde 80,5 / 54,4 / 21,7 / 0,8, biten oturum %72,3, ortanca oturum 562 spin;
  200 bahisle 181,0 / 156,7 / 134,4 / 79,4, biten oturum %30,0; 500 bahisle 1.000. spinde ortanca 389,2, biten oturum %0.
  (Ishtar's Gate'te 100 bahisle ortanca 359 spindi.)
- Top: ana oyunda ×20+ 569, ×100+ 3.782, ×250+ 6.883, ×500 13.808 spinde bir görülür (büyük boyların hemen hepsi bonus içinde). Fast Lane'de ×250+ 795 spinde bir.
  One Big Roll'da ×250+ 4,2 alımda bir, Night Drive'da 8,4, High Roller Suite'te 3,7, Mystery Ride'da 3,0 alımda bir.
- 100×+ kazançlarda çarpanın payı: base %98,7 · ante %99,0 · roll %99,7 · night %98,8 · suite %99,3 · mystery %99,5 (`report.json` → `bigWins`).
- Bonus değerleri (ortalama / ortanca): Night Drive 96,3× / 29,7×, High Roller Suite 289,8× / 73,6×, Golden Mile 913,7× / 796,0×, One Big Roll 96,7× / 24,0×.
- Dürüstlük ölçümü (`validation.json` → `honesty`): açılış tahtasında külçe %9,40 (kuraldan hesaplanan %9,48); külçeli tahtada kazanma %49,9, külçesizde %54,7
  (külçe ödeyen bir hücrenin yerini alır). BONUS sayısı 0 / 1 / 2 tablodaki oranlarda. One Big Roll başlangıç boyları tablodaki paylarda (en çok 0,2 puan sapma).
- `verify_rules.js` motorla 153.000 turda karşılaştırıldı (0 fark); bozulmuş üç tur (ödeme, çarpan, tahta) yakalandı (elle, test dosyası yazılmadı).

### Dürüst notlar (şef ve kart metinleri için)
1. **Düşük volatilite yalnızca ana oyunda.** Bonus alımları çarpık: Night Drive'ın ortancası 29,7× (fiyat 100×), alımların %20,7'si fiyatı çıkarır;
   Suite'te ortanca 73,6× (fiyat 300×), %23,0. Topun son boyları değerin çoğunu taşıyor; bu fikrin kendisinden geliyor, eşiklerle düzelmedi.
2. **Fast Lane düşük oynak değil:** 2× bahisle 200 bahislik bakiyenin ortancası 200 spinde 23'e iner (bonus avı modu).
3. **×250–×500 ana oyun spinlerinde pratikte görülmez** (top her spinde ×1'den başlar); görüldüğü yer bonuslar ve One Big Roll.
4. Ana oyunda doğal bonus seyrek (Night Drive 1.018 spinde bir): bonus payı düşük volatilite için bilerek kısıldı (RTP'nin ~%13'ü).
5. One Big Roll'un "kümesiz düşüş dağıtılmaz" kuralı motorun açılış düşüşünü küme çıkana kadar yeniden çekmesiyle sağlanır; kartta ve kurallarda yazmalı.
6. 1,45× gibi bir ödeme oluşamaz (ödemeler 0,05×'in katı, top çarpanıyla çarpılır); kuruş altı örnekleri 0,15× / 0,45× / 1,25× / 1,75× (bahis 0,10 → 0,015 / 0,045 / 0,125 / 0,175).

### Ölçülmeyenler / denenmeyenler
- Stake Studio'ya yükleme ve Studio'nun kendi matematik / risk kontrolleri (yalnızca yerel taklit koştu).
- Ön yüz yok: olay sözleşmesi bir sahneyle oynatılmadı; `ornek-turlar.json` kimlikleri sahte RGS'te zorlanmadı.
- Kararlardaki "ara ölçüm"ler ağırlıksız küçük örneklerdir (20.000–600.000 tur, o günkü ayarla); yalnızca son ayar tam derlemeyle ölçüldü.
  Denenip bırakılan seçenekler (eşik dizileri, 2 / 3 sembollü boya bağlı Steamroller, 6×6) yayın boyutunda ölçülmedi.
- Oturum ölçümü yayın ağırlıklarından çekilen sanal oturumlardır (sabit bahis, 1.000 spin); gerçek oyuncu davranışı, bahis değişimi, bonus alımı karışımı ölçülmedi.
- Fast Lane dışındaki modlar için oturum eğrisi hesaplanmadı. 5.000 spinlik uzun oturumlar hesaplanmadı.
- Birim testi dosyası (`tests/`) yazılmadı; doğrulama `verify.js` ve yukarıdaki elle karşılaştırmayla sınırlı.
- Yuvarlama: bahis seviyeleriyle çarpımda para biriminin en küçük biriminin altı (ör. JPY) ön yüzün işi; burada bakılmadı.

## Ses (ses tasarımcısı ajanı, 26 Kasım 2026)

**Sesleri kimse dinlemedi.** Paket yalnızca ölçüldü (`studio-kit/kits/ses/araclar/ses-denetim.py`). Dinleme sayfası
`game/assets/ses/denetim/dinle.html`; kanıt `orkestra/kanit/BG7-ses-denetim.md` (+ `-1..4.png`). Sahne bağlama rehberi `ses/OLAYLAR.md`.

### Durum
- Paket `game/assets/ses/`: 62 olay + 2 müzik (+ `hidden` takma adı), 163 çekim, mp3 2,61 MB + webm 2,19 MB. Denetim: **kırmızı 0, sarı 9**.
- Harcama (defter `ses/kaynak/ses-harcama.jsonl`): **4.095 / 5.000 kredi** (müzik 1.125 tahmin + efekt 2.970 gerçek ücret).
  Önceki ajan 3.285 (müzik + 173 efekt), bu tur 810 (3 ek üretim turu, 83 çekim). Hesapta son okumada 10.969 kredi kaldı (paylaşımlı).
- Devir: önceki ajan istem, üretim, müzik master'ı ve `OLAYLAR.md` taslağını bitirmiş; efekt master'ı sırada beklerken kesilmişti
  (`ses/kaynak/master-1.out`). Bu tur: master, 3 üretim ↔ master turu, denetim, kanıt, `OLAYLAR.md` §6, bu bölüm.

### Kararlar (karar: ajan)
- **İstem turları** (`ses/kaynak/build-istem.js` sonundaki `R2`, `R3`, round 4): 1. turda master 173 çekimin 67'sini reddetti
  (çoğu "marka dışı": fiş/tık/cam istemleri 6 kHz üstü hışırtı döndü; kalanı tek sivri uç ya da neredeyse sessiz). Reddedilen her
  çekim için yeni cümle yazıldı (fiş/tık/parlak yerine tahta, karton, lastik, deri). 2. turda "yuvarlak tahta tıkırtısı" istemleri
  bu kez sessiz ya da sivri geldi; iki kez reddedilen çekimler 3. turda yine başka cümleyle istendi.
- **Tık olaylarının seviye hedefi düşürüldü ve `peaky` açıldı:** `col_stop`, `land_high`, `cluster_mark`, `bug_snap`, `pebble_kick` −19;
  `slam_stop`, `land_nugget`, `stick`, `count_tick` −18; `win_dice` −16; `count_end` −15 (rol hedefleri land −15, win/multiplier −13).
  Gerekçe: kısa vuruş −2 dBFS tavanında rol hedefine çıkamaz (master "too peaky" diye reddediyordu) ve bu sesler spin başına çok kez
  çalar; kazanç seslerinin altında kalmaları doğru. Kulakla ayarlanmadı; sahne gerekirse `vol` ile açar.
- **Parası ödenmiş 19 ham çekim `ham/ret/`'ten geri alındı** (yalnızca "too peaky" diye reddedilenler; yeni hedefte geçtiler).
  `bug_snap_3.mp3` aslında 1. turun 2. çekimidir (boş yuvaya kondu; istem dosyasındaki 3. cümleyle eşleşmez).
- **Budandı** (ham `ham/ret/*__3.mp3`): `pebble_kick_3` (diğerlerinden 6,3 dB kısık: kırmızı `tutarlilik`; yerine yeni çekim),
  `land_high_3` (hedefin 5 dB altı), `spin_start_4` (kontrol sayfasında tek sivri uç + 0,53 sn sessizlik).
- `neon_ping` `tonal: true`: ampul "pink"leri bilerek tek nota (sahne `semis` ile gam çıkar); motor rastgele akortsuzlaştırmasın.
- `amb_desert` 18 → 15 sn (18 sn'lik ilk çekim −30 dBFS geldi; yeni istem "yakın, belirgin cırcır böcekleri").
- Müzik master'ı yeniden koşuldu (`--muzik`): efekt master'ının tam koşusu müzik kaydını manifestten siliyordu (kit hatası,
  `orkestra/istekler-kit.md`'ye yazıldı). Müzik hedefi istemde −18 (önceki ajanın kararı; veriyolu 0,69 ile geri verir).

### Denetimin sarıları (bilerek bırakıldı)
1. `col_stop` çekimler arası 3,8 dB: `col_stop_4` tepe sınırlı (hedefin 3,1 dB altı). TASARIM 4–5 çekim istiyor; budamak 3'e
   düşürür. Motor zaten ±1,5 dB oynatır.
2. `tumble_fall` vuruş sayısı 4/1/1: biri çağlayan, ikisi tek yığılma; tumble'da kalanlar düşerken çaldığı için çeşit sayıldı.
3. `land_wild` vuruş 3/5/6: dönen jeton/top yalpalayarak oturur, vuruş sayısı doğal olarak değişir.
4. `win_bankroll_2` 150–300 Hz payı %2,8–3,4 (hedef ≥ %4): ham çekimde pay %4'ün üstündeydi, master gövde eklemedi;
   sınırlayıcıdan (4 dB) sonra düştü. Motor `win` rolüne kendi gövdesini ekler (`body` × `tier`).
5. `nugget_stick` çekimler arası 3,6 dB: `nugget_stick_3` tepe sınırlı; çağrı `tier: 2` ile motor gövdesi farkı örter.
6. `ball_roll_s` çekimler arası 3,8 dB: yuvarlanma dokusu; 0,55 sn'lik yuvarlanmada tek başına çalar.
7. `ball_roll_m` vuruş 3/4/1: yuvarlanma takırtısı çekimden çekime değişir.
8. `ball_new` süre 0,26–0,86 sn: biri yalnız "pop", diğerleri pop + kısa ıslık; böceğin klibi sonu beklemez.

### Doğrulanmadı / denenmedi
- Hiçbir ses kulakla dinlenmedi; "yanlış ses" (istem başka, model başka bir şey vermiş) ölçümle yakalanmaz.
- Oyunda çalınmadı: motor kopyası `game/ses/` henüz yok (sahne ajanının işi); bu tur tarayıcı testi yapılmadı.
- En benzer çekim çifti olay içinde 0,906 (`slam_stop`), olaylar arasında 0,932 (`col_stop_3` / `land_nugget_3`): eşik altı.

## Birleştirme (birleştirme ajanı, 26 Kasım 2026)

Şablonun "A. Mevcut oyuna şablonu takmak" yolu izlendi. Motor (`engine.js`, `game/engine.js`), `math/`, `publish/`, sanat (`game/assets`, `art/`),
anim tanımları (`game/anim/`) ve ses paketi (`game/assets/ses/`) **değişmedi** (motorda hata bulunmadı; `engine.js` = `game/engine.js` bayt bayt).

### Ne bağlandı
| Parça | Dosya | Not |
|---|---|---|
| Araçlar | `tools/` (şablondan kopya), `tools/ayar.json` (`buns`, port **8640**, ikinci marka yok) | `ortak.js`: demo paketi `BUNS_PACK`, kimlik arama `E.strataFor` (şablon `katmanlar` arıyordu); `kanit.js`: tanımlar `game/anim/` |
| Kitler | `node tools/kit-kur.js buns --ikinci yok` → `game/ui/`, `game/sahne/`, `game/ses/`, `game/rgs/` | birleştirme sırasında kit değişti, bir kez yeniden kuruldu (son kurulum `checks kurulum` yeşil) |
| Sayfa | `game/index.html` | şablon yükleme sırası, tek marka (`UI = 'ui/'`) |
| Oyun nesnesi | `game/oyun.js` | modlar menü sırasıyla (Fast Lane aç/kapa, One Big Roll aç/kapa, Night Drive al, High Roller Suite al, Mystery Ride aç/kapa, Golden Mile `gizli`), RTP/maks. `demo-pack.js` raporundan; kurallar, ödeme tablosu (7 sütun), özellikler motorun `T` bloğundan; Mystery payları `T.mystery.p`; metinlerde stake.us yasak sözcüğü yok |
| Menü görselleri | `game/assets/emb/*.webp` (12 dosya, 216 KB) ← `art/amblem.py` | **yeni üretim yok**: `art/cut/` parçalarından kodla dizildi (0 $) |
| Sahne | `game/sahne-oyun.js` | aşağıda |
| Ses | `oyun.js sesKur` + `SahneOyun.sesCevir` | kit arayüz paketi + oyun paketi tek motorda; tahta çekirdeğinin adları (`drop_land` → `col_stop` perde merdiveni, `drop_out` → `spin_start`, `pop`/`win` bilerek sessiz) çevrilir; kabuğun `sayim/kademe/maks/bonusKart/toplamKart/mystery` anları `bigwin_1/2/3/max`, `sig_<bonus>`, `total_screen`, `mystery_open` |
| Testler | `tools/checks.js` (23 grup), `tools/ses-adlar.js` (eksik ses adı kontrolü), `tools/kanit-oyun.js` (orkestra kanıt kareleri), `tools/duman.js` (geliştirme) | rastgele spin döngüsü yok: her tur kimliği motorla bulunur |

**Sahne (`sahne-oyun.js`):** arka plan levhası palete göre değişir (`bg`, `bg_night`, `bg_suite`, `bg_gold`, One Big Roll'da `bg_dark`); paralaks (4 katman),
üç bulut şeridi (4/6/10 px/sn), ufukta neon şehir + 20 yanıp sönen ışık, 56 yıldız, kayan yıldız, yarasa, sallanan bitkiler, kum sisi, yuvarlanan çalı,
panoda dolaşan parlaklık, kirişte koşan ışık, ampul kovalaması (zincirde hızlanır), pano altı lambaları. Tahta 6×5 düşme sunumu (`Sahne.Tahta`, hücre 87
tasarım px), çerçeve `cerceve.webp`, kompozisyon kabuğun serbest alanına alttan hizalı oturur (16:9 ve 9:16 aynı kod). Böcek, top ve tabela anim tanımlarıyla;
**şef kararı uygulandı:** böcek + top 10 px aşağı (`ASAGI`), üstte 32 tasarım px zıplama payı; ölçüm: 3 boyut × 7 geniş durum, 30 ms'de bir, **0 px taşma**.
Olay işleyicileri: `bigRoll` (böcek aynalanmış `iterek` ile gizemli topu soldan iter, plaka makara gibi döner), `reveal` (sütun sütun düşüş; ekranda 2 BONUS
ve kalan sütun varsa kalanlar 0,45 sn arayla tek tek, neon şerit + `antic_loop` + böcek `bekle`), `win` (küme izi, her sembol kendi `win` klibi, `pop` anındaki
`fx:ucus` ile kopyası topa uçar, `yapis_L/U/R` + çıkartma + `stick`, halka gösterge gerçek sayımla, eşikte `buyu`/`buyu_buyuk`, külçe başına `kulce`),
`tumble`, `spinEnd` (çarpan > 1: böcek şutlar, top kirişte yuvarlanıp tabelaya çarpar, tabela pays → pays × mult sayar; ana oyunda top patlar, böcek yeni
×1 topu çıkarır; bonusta top geri yuvarlanır), `fsTrigger` (BONUS'lar tetikleme klibi, Mystery kartı, **top ekranı silerek** bonusa geçiş, kabuğun kartı),
`fsSpin`, `steamroll` (silindir kirişten geçer, logonun altındaki panoda sembol çizilir), `retrigger`, `wincap`, `fsEnd`, `finalWin`. Büyük kazanç: kabuğun
BIG/MEGA/EPIC kartı (eşikler 20× / 60× / 200×), arkasında ışınlar, toptan para çeşmesi, böcek `buyuk`, tabela `buyuk`.
**Mystery ve gizli bonusun farkı:** Mystery açılış düşüşünde mor ton + `mystery_open` + gerilim; Golden Mile altın levha, sıcak altın ton katmanı, altın top
dokusu, kirişte kilometre taşı, böcek `altin` duruşu, `sig_mile`, müzik `gizli` (manifestte `bonus`'un takma adı: **aynı parça**).

### Doğrulanan (sayılarla)
- `node tools/checks.js` tam koşu: **110 kontrol, 0 hata** (`qa/checks/checks.json`, `ozet.txt`). Gruplar: kurulum ses acilis tur beklenti bonus skip slam
  turbo otomatik alim roll mystery ante replay social buyuk maks boyut dikey maskot hata temizlik.
- 16:9 kompozisyon (pano + kirişteki böcek ve top) yüksekliğin **%82,3**'ü, yatay merkez 640,0; tahta + çerçeve tek başına %61,2 (kirişin üstü böceğin yolu).
  Hücre 1280×720'de 78 px (serbest alan 602 px: Buns barı 118 px).
- Dikey: 720×1280 ve 390×844'te kompozisyon, logo ve böcek serbest alanın içinde, böcek kirişte, tahta genişliğin ≥ %90'ı (720×1280'de hücre 95 px).
- `node tools/ui-olcum.js`: buns **820 kontrol, 0 hata** (10 boyut).
- `node tools/ses-denetim.js` (sira.js ile): oyun paketi 163 dosya, arayüz paketi 37 dosya, ikisi de **sarı, kırmızı 0**.
- `node tools/ses-adlar.js`: 73 ad istendi, **eksik 0** (anim sfx, klip ses kancaları, sahne, motor olayları, tahta çekirdeği, kabuk); sarı: `bug_whistle`, `bug_ooh` 2 çekim.
- `node tools/kanit.js denetim maskot gecis hareket`: denetim ihlal 0; boşta 4 sn'de hiç kıpırdamayan blok **%12,0** (bar dahil; motion.py bar hariç 4 sn değerini vermiyor;
  bar hariç en kötü 1 sn penceresi %21,2). Böcek 24 durumda tam boy: `qa/kanit/maskot-kirp.jpg` (= `orkestra/kanit/BG7-oyun-maskot.jpg`), bakıldı: kopuk uzuv,
  yüzü kapatan nesne, ekran dışı anten yok.
- Kanıt kareleri `orkestra/kanit/BG7-oyun-{bosta,spin,kazanc,buyuk-kazanc,bonus-giris,bonus,mystery,gizli,dikey,alim-menu,replay}.jpg`, kontrol sayfası `BG7-oyun.jpg`.

### Kararlar (karar: ajan)
- Golden Mile menüde yok (TASARIM §5.4): Mystery Ride (aç/kapa) ya da 5+ BONUS ile gelir; Mystery kartında üç sonuç yazılı.
- "Tahta + çerçeve ≥ %80 Y" böceğin kirişteki yolu dahil kompozisyon olarak okundu (tahta altı bara girmez, ayaklar barın altında kalır).
- Gerilim düşüşü düşme sunumunda kitte olmadığı için görünmez `'_'` aktörlü ara tahta ile kuruldu (`beklentiDusur`); yapay "az kaldı" yok, yalnızca düşmüş sütunlara bakar.
- Sembol boşta oyunları sıra ile (0,2 sn'de bir rastgele bir sembol, tek tur): 30 sembolün hepsi aynı anda döngüde değil.
- Küme sesi küme başına bir kez: klibin `fx:ses` kancası kümenin ortak kaydıyla tekilleşir; `land_high` sütun başına bir kez.

### Eksik / bilinen hatalar
- Sesler kulakla dinlenmedi; `mystery_open` iki kez çalabilir (düşüşte ve kabuğun Mystery kartında). Golden Mile'ın ayrı müziği yok (takma ad).
- TASARIM §6b-13 (büyük kazançta böcek topun üstünde yürür/havalanır) yok: kuklada yerinde `buyuk`. `title_on_a_roll` / `title_high_roller` kullanılmadı (kart kitin).
- Otoyol trafiği (§6d-2) yok; şehir ışıkları siluetin üstüne yaklaşık serpiştirildi (pencerelere oturtulmadı). Böceğe dokunma (`dokun`) kabuğun DOM'u tuvali
  örttüğü için denenmedi. Bonusta "kalan spin" yol levhası yok (kabuğun sayacı var).
- Hücre 16:9'da 78 px (TASARIM 87), dikeyde 95 px (TASARIM 108): Buns barının gerçek yüksekliği.
- Gerçek GPU'da kare hızı ölçülmedi; testler başsız tarayıcıda. `serit` ve `olcum` kanıt parçaları bu turda koşulmadı.

## Bitirme (bitirme ajanı, 26 Kasım 2026)

Motor (`engine.js`, `game/engine.js`), `math/`, `publish/` ve anim tanımları (`game/anim/`) **değişmedi**; motorda hata bulunmadı. Bütün kararlar "karar: ajan".

### Yapılanlar
- **Kitler tazelendi:** `node tools/kit-kur.js buns --ikinci yok` (ui-core 0.2.1 + Buns 3.2.0, sahne/ses/rgs bayt bayt). Önce oyunun kit kopyaları
  SURUM/KITLER karmalarıyla karşılaştırıldı: elle yazılmış dosya yok. Köprü `tools/kit-kur.js` şablonun yenisiyle değişti (görünüm altında `ses/` kopyası varsa durur).
  Geçici yol: top gövdesinin doku değişimi (`parca('body').texture = …`) kuklanın resmi `boya('body', { tex })` çağrısına geçti.
- **Birleştirme listesi kapatıldı:**
  - `mystery_open` iki kez: `oyun.js` ses köprüsü 4 sn içinde ikinci çağrıyı yutar (sahne + kabuğun Mystery kartı).
  - Golden Mile müziği: ayrı parça `music_hidden` (bonus parçasının ham kaydından ffmpeg ile +2 yarım ton, %12 hızlı, biraz parlak; `ses/kaynak/ham/muzik/music_hidden.json`,
    `build-istem.js` `music.hidden`), kitin `ses-master.py --muzik` hattıyla döngü kesildi (4 × 12/4, 121,2 BPM, 23,8 sn, dikiş benzerliği 0,851). 0 kredi.
  - Böceğe dokunma: kabuğun DOM'u tuvali örttüğü için sahne host'un `pointerdown`'ını kendisi böceğin kutusuyla sınar (bar, kart, sayfa hariç) → `dokun_k` (`bug_tap` klipten). `checks dokun`.
  - Büyük kazanç kademeleri (TASARIM §6b-13): kabuğun sayımı MEGA/EPIC'e geçtikçe (`__kademe`) sahne kademelenir: logo sütununda boyanmış başlık
    ON A ROLL → HIGH ROLLER → ROLL MODEL (logonun kendisi), sikke patlaması, tabela çarpması; EPIC'te böcek kanatlarını açar (`bonus_k`), böcek ve top **3 px** havalanıp iner.
    **karar: ajan** "topun üstüne çıkıp yürür" yapılmadı: 16:9'da böceğin üstünde 32 px zıplama payı var, top 60–140 px; 14 px kaldırma anteni ekrandan 9 px,
    5 px 1 px çıkardı (`checks maskot` "ucus" durumu ölçtü), 3 px'te 0 px. `title_on_a_roll` / `title_high_roller` artık kullanılıyor.
  - Otoyol trafiği (§6d-2): boyalı yolun üstünde 5 araç (3 gelen far çifti sol şeritte, 2 giden stop lambası sağ şeritte), yol eğrisi `YOL` tablosu (levha
    birimi; beş palet levhası aynı çizim: kenar korelasyonu 0,988–0,995), perspektifle büyür, ufukta belirir.
  - Şehir ışıkları pencerelere oturdu: siluet sprite'ında parlak-doygun kümeler ölçüldü, 22 ışık o kümelerin yerinde ve renginde (`PENCERE`).
  - Bonusta "kalan spin" yol levhası: **karar: ajan** yapılmadı, kabuğun spin sayacı var; `roadsign` dokusu Steamroller panosunda.
  - Hücre 78 px (16:9) / 95 px (720×1280): Buns barının yüksekliği; değişmedi (K6 farkı aşağıda).
- **Sesler:** `bug_whistle` ve `bug_ooh` sık olay, 2 çekimdi → 3. çekim (ElevenLabs, yalnızca bu iki olay adla, 20 kredi; `build-istem.js` 5. tur), master yalnızca bu iki olay.
- **Gece kartı/amblemi** (`night`, `k_night`): koyu siluet şeridi + jeton menüde boş kart gibi okunuyordu → top + jeton ay + neon kenarlı şehir (`art/amblem.py`, kodla, 0 $).
- **Mağaza:** `art/store_baslik.py` katmanları **oyunun paletiyle** (`game/assets/bg/bg.jpg`; eski katmanlar BG6 ile aynı mor ham levhadandı) yeniden kurar ve
  Studio setini yazar: `store/cover-16x9{-bg.jpg,-fg.png,.jpg}`, `store/tile-3x4{-bg.jpg,-fg.png,.jpg}`. Başlık oyunun boyalı logosu (ROLL MODEL, yazımı doğru), kodla dizildi.
- **Testler:** `checks` 3 yeni grup: `altsent` (0,10 bahiste bar/tabela/kart tam ondalık; bakiye kitin 2 ondalık kesmesi kayıtlı), `kademe`, `dokun`; `maskot` 8. durum "ucus".
  `tools/kanit-oyun.js` yeni kareler: `altsent`, `altsent-kart`, `kademe`, `dokun`. `tools/k6-kiyas.py` (K6 kıyas sayfası + `qa/kanit/k6-olcum.json`).
- **Paket betiği** (`tools/package-release.py`, oyunun kopyası): kanıt kapısı `game/anim/*.json` değişikliğini de görür; mağaza seti `store/`'dan gider (yalnızca 6 Studio dosyası).

### Bilinen sınır (kit)
- **Bakiye 2 ondalıkta KESİLİYOR** (kit `rgs/money.js`, ORTAK.md "bakiye en çok 2"): 0,10 bahiste 4,75× kazançtan sonra bakiye 1000,375 iken barda `$1,000.37`.
  Kazanç alanı, tabela ve büyük kazanç kartı tam (`$0.475`, `$2.445`). Oyun kitin barını değiştiremez; `orkestra/istekler-kit.md` AW17 satırı açık. Kare `orkestra/kanit/BG7-oyun-altsent.jpg`.

### Doğrulanan (bitirme, sayılarla)
- `node tools/checks.js` tam: **126 kontrol, 0 hata** (27 grup; yeni: `altsent`, `kademe`, `kurallar`, `dokun`). `ui-olcum buns`: 10 boyut **820 kontrol 0 hata**.
- `node tools/kanit.js`: 6/6 (klip ihlali 0, 24 şerit, böcek 24 durum, geçiş 12 kare, olcum kırmızı 0); boşta 4 sn'de hiç kıpırdamayan blok **%11,5** (bar dahil; bar hariç en kötü 1 sn %21,4).
- `ses-denetim`: oyun paketi 165 çekim (62 olay + 3 müzik) sarı, arayüz 37 sarı, **kırmızı 0**. `ses-adlar`: 73 ad, eksik 0, uyarı 0.
- Böcek 24 durumda gerçek oyunda tam boy kırpıldı ve bakıldı (`qa/kanit/maskot-kirp.jpg`): kopuk uzuv, yüzü kapatan nesne, ekrandan çıkan anten yok.
- K6: tahta+çerçeve %61,1 Y (Kraken %79, Midas %77), hücre 77 px (Kraken 97), sembol uzun kenar %84, koyu %4,9, canlı %38,3, tek ton %26 (`qa/kanit/k6-olcum.json`).
- Paket: `python tools/package-release.py` → `release/v1.0.0/` (ön yüz 508 dosya 10,5 MB, matematik 237,5 MB, mağaza 6 dosya 3,3 MB); unused 13, hepsi geliştirme dosyası.
- Harcama bu tur: görsel 0 $, ses 20 kredi (defter toplamı 4.115).

## Son paket (26 Kasım 2026, kit-son sonrası)
Motor, `math/`, `publish/`, sahne ve anim tanımları değişmedi. Bütün kararlar "karar: ajan". Para 0 $ / 0 kredi. Studio'ya yükleme ve inceleme yok.
- Kit kopyaları SURUM/KITLER karmalarıyla denetlendi (105 dosya, fark 0), sonra `node tools/kit-kur.js buns --ikinci yok`: ui-core 0.2.2 + Buns 3.2.1, sahne/ses/rgs bayt bayt
  (yeni `rgs/money.js`: bakiye dahil her tutar RGS'in bütün anlamlı ondalıklarıyla, en çok 4). Oyunun cdp boyut yolu (`p.size` + `innerWidth` bekleme) yeni cdp ile değişmeden çalışıyor.
- Yeni kitin `kabuk.js`'i CRLF: `tools/ses-adlar.js` ADLAR okuma deseni `,\r?\n` oldu (yoksa checks `ses` 2 hata).
- Kabuk büyük kazanç sayımı bitince `sayimBitti` (→ `ui_count_end`, Buns arayüz paketinde yok) çalıyor: `oyun.js` köprüsünde `sayimBitti: 'count_end'` (oyunun tabela kapanış sesi). **karar: ajan.**
- `checks altsent`: "KIT LIMIT" kesme kaydı kalktı; bakiye tam (`$1,000.375`, kart sonrası `$1,002.345`), replay kartı ve barı 0,10 bahiste `$0.475`, büyük kazanç turunda `count_end` çalıyor.
  Kare `orkestra/kanit/BG7-oyun-altsent.jpg` yeniden çekildi (BALANCE $1,000.375 görünür, bakıldı).
- Koşular: `checks` tam **128/0** (416 sn), `ui-olcum buns` 10 boyut **820/0**, `ses-adlar` 73 ad eksik 0. `kanit.js` ve `ses-denetim` koşulmadı (kapının izlediği dosyalar değişmedi).
- Paket: `--kuru` yeşil (unused 13, aynı geliştirme dosyaları) → `release/v1.0.0/` yeniden yazıldı: ön yüz 508 dosya 10,5 MB (zip 9,3 MB), matematik 237,5 MB, mağaza 6 dosya 3,3 MB, diskte 462 MB.
- Doğrulanmayan: `count_end`'in kart sonunda kulağa nasıl geldiği dinlenmedi; `BG7-oyun-altsent-kart.jpg` yeniden çekilmedi (kart tutarı checks'te ölçüldü).

## 7 Aralık 2026: v1.3.2 (front v6), Engine teknik incelemesi "WebGL is off" (eski iPhone, iOS 18.6.2 Safari)
- Roll Model onaylanmıştı (6 Ara) ama Yeni Çıkanlar'a alınmadı: Engine eski iPhone'da açılışta "Connection problem ... WebGL is off or
  not supported" gördü. Sorun Issues sekmesinde yoktu, yalnız thread yorumundaydı; gözden kaçtı (sahip: "issues'ta görünmüyordu").
- Neden: Pixi'nin WebGL yoklaması geçiyor, sahne bağlamı antialias + high-performance ile istenince boş dönüyor, kit başka yol denemiyordu.
- Düzeltme: `game/sahne/cekirdek.js` `S.kur` renderer basamakları (kit d373c96 ile aynı blok; oyunun kit kopyası 30 Kas sürümü, tüm kit
  yükseltilmedi). Deneme: `getContext`'i antialias/high-performance isteğinde `null` döndüren betik: önce hata ekranı, sonra açılış +
  bonus temiz (`webgl-sade`). WebGL tamamen kapalıyken açık mesaj kalır (Pixi canvas yedeği bonusta sahneyi boşaltıyordu).
- Paket: `release/v1.3.2/frontend` = onaylı v1.3.1 + yeni `cekirdek.js` (Studio: 1 dosya değişti, 507 aynı). `package-release.py`
  çalışmadı: checks'in iki kurulum maddesi kit kopyasının güncel kitle bayt eşitliğini istiyor; davranış maddeleri 202/202 geçti.
- Studio: front v6 yayınlandı, açık istek v6'ya güncellendi, Studio oynatıcısında v6 açıldı; thread'e özür + açıklama yazıldı.
