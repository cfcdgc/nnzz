# Genie Loophole v0.2.1 (BG28, BunsGame): yükleme notu

Paket: `release/v0.2.1/` (`manifest.json`, ön yüz / matematik / mağaza zipleri). Studio'ya yükleme ve incelemeye gönderme
şefin/sahibin işi; kural gereği sahip önce Studio'da kendisi oynar (bu ajan yüklemedi, göndermedi, commit etmedi).

## Ne yüklenecek
- **Matematik** (`release/v0.2.1/math/`): `index.json`, 6 mod (`base`, `rubthelamp`, `onewish`, `threewishes`, `masterwish`,
  `mysterylamp`) için `lookUpTable_<mod>_0.csv` + `books_<mod>.jsonl.zst`. RTP her modda %96,69, maks. 5.000×.
  Doğrulama `math/validation.json` (`verify.js` tam doğrulama, geçti). Studio oynaklığı yerel taklitte 5,858 (düşük).
- **Ön yüz** (`release/v0.2.1/frontend/`): `index.html` kökte. Yalnız tam davranış koşusunda yüklenen dosyalar + `assets/art/sym`,
  `assets/art/bonus` (kurallar sayfası resimleri).
- **Mağaza** (`store/`): 3:4 ve 16:9 arka plan + ön plan katmanları (başlık yok; editör ekler).

## v0.2.1: yalnız ön yüz (4. tur denetim), matematik v0.2.0 ile bayt bayt aynı
- Kuyruk (cikis, 1920): şerit tail1'in yuvarlak ucundan biraz genişti; kenarı tail1'in kendi konturunun 2-5 px dışında ona paralel
  koşuyor, ikinci kontur ve dolgusuz kama gibi okunuyordu (aradaki macenta şerit perdeyle aynı renk). Şimdi şeridin merkezi tail1'in
  boyasındayken iki kenarı da tail1'in opak pikselleri içinde tutulur (tail1 dokusunun alfa'sı), sonra kenar adım adım açılır:
  şerit tail1'in konturunun altından çapraz çıkar.
- Unbottled doruk (1920): cin başlığın önünde; kaldırdığı el "ED" harflerinin önünde görünür. Sayaç ve FREE SPINS önde kalır.
- Toplam sahnesi: jetonlar lamba ile cin arasında uçar (ağızdan çıkar, cinin arkasından geçer): MAX duruşunda yüzü örtmez.
- Telefon: logo pencere genişliğinin %37'si (%42 idi; işaret parmağı LOOPHOLE'a değiyordu). Three girişinde mühürler düşerken
  belirir (üst kenarda yarım kesik küre yok).
- Kırpım: `orkestra/kanit03/BG28-kirpim-v5/` (maskot pozları, kazanç 0-3 sn, üç giriş, bonus toplamı ve MAX; iki boy).

## v0.2.0: Front v2, matematik değişmedi
Bu turda (ön yüz düzeltmesi) matematiğe dokunulmadı. v0.1.0 paketine göre yalnız `mysterylamp` farklı (Mystery 2 sütun: her
Mystery spininde 1.–2. makarada birer BONUS, RTP %96,69, `math/MYSTERY-2SUTUN.md`); diğer 5 mod ve `index.json` bayt bayt aynı.
Matematik yüklenirken `mysterylamp` dosyaları da yenilenmeli.
- Kit: ui-core 0.3.6 + buns görünümü 3.2.2 (`kit-kur buns --tam --ikinci yok`). Kart ya da toplam sahnesi ekrandayken barın WIN/TOTAL
  alanı boş; tavanda toplam tavanlı tur toplamı, MAX WIN başlığı sayımdan sonra;
  büyük kazanç kartının TAP ipucu koyu hap (0.3.5); boyalı son tutar orantılı aralıkla (0.3.6).
- Bonus toplamı kart değil, oyunun kendi sahnesi (`oyun.sayimSahnesi`): bonusun giriş tablosu, lamba, sevinen cin, boyalı bonus adı;
  tutarı ve MAX WIN'i kit yazar.
- Her bonusun kendi giriş sahnesi (küçük lamba, cin lambanın ağzından çıkıyor; Unbottled'da kasırga lambanın ağzından yükseliyor).
  Duman ve patlama lambanın arkasında; cinin kuyruğunun ağza girdiği yerin önünde sis yok.
- Maskotun dumanı her pozda lambanın ağzından çıkıyor (kaynaksız duman bulutları kaldırıldı); kuyruk ucu tek maskeyle ağız halkasının
  arkasından oyuğa giriyor (ayrı uç, kama, boşta mürekkep yok); telefonda cin ve ağız ekranda.
- Kazançtan sonra tahta ~2 sn'de tamamen boşta: hatlar, tabela ve yanan ×2 ×3 ×5 mühürleri birlikte söner (ana oyunda çarpan
  taşınmaz; bonuslarda yanık mühür bonus sonuna kadar yanık kalır).
- Tahtadaki kazanç tabelası barın metnini aynalıyor (aynı kaynak, kitin para biçimi) ve değiştiği anda sahne çiziliyor: bar ile aynı
  boyamada ekranda; bar boşken tabela da gizli. Kazanç izleri spin bitince ~2 sn'de sönüyor.
- Büyük kazanç kartında boyalı BIG/MEGA/EPIC/MAX WIN başlıkları, lamba ağzından jeton çeşmesi.
- Uç ölçümü (`qa/dev/uc-olcum.js`, 1920x990 ve 390x844, geçişlerin her 50 ms karesi): ekran dışı, bar altı, ipucu üstü ihlali ve
  tabela/bar para farkı sonuçları `qa/kanit/uc-olcum.json`.
- Kırpım kareleri: `orkestra/kanit03/BG28-kirpim-v4/` (hedefli, `LISTE.txt`); tam set `BG28-kirpim-v3/`.

## Mod adları (oyunda, replay'de, index.json'da aynı)
Base · Rub the Lamp (`rubthelamp`, 2×, aç/kapa) · One Wish (`onewish`, 100×, aç/kapa) · Three Wishes (`threewishes`, 100×, alım) ·
Master Wish (`masterwish`, 300×, alım) · Mystery Lamp (`mysterylamp`, 300×, aç/kapa; %60 Three Wishes / %32 Master Wish /
%8 Unbottled). Unbottled gizli, satın alınamaz.

## Replay için örnek kimlikler (`math/validation.json` → `examples`)
base: kayıp 6, kazanç 1, Three Wishes 10000001, Master Wish 20000001, Unbottled 30000001, sözleşme tabanı 30000024,
maks. kazanç 10151382 · rubthelamp: maks. 20004148 · onewish: maks. 49557 · threewishes: maks. 66920 · masterwish: maks. 2263 ·
mysterylamp: Three 1, Master 10000001, Unbottled 20000001, maks. 49302.

## Test sonuçları
- `node tools/checks.js` tam koşu (v0.2.1, kit 0.3.6): **109 kontrol, 0 hata** (bonus toplamı oyunun kendi sahnesi dahil) (gerçek sahne, sahte RGS; social grubu: Game Info bölüm bölüm normalle aynı,
  `Kabuk.sosyalTara()` temiz, XGC'de "$" yok; para: bakiye/bahis 2 ondalık kesilir, kazanç tam (alt-sent) gösterilir).
  Bu oyuna özel gruplar: `mystery` (satın alma spini, lamba sayımı, 2. lambadan sonra yavaşlama, ayrı kart yok), `unbottled`
  (6×7 tahta, sözleşme tabanı 450×), `wish` (One Wish).
- `node tools/ui-olcum.js buns`: 10 boyut, **820 kontrol, 0 hata**. `node tools/kanit.js`: 6 parçanın hepsi geçti
  (klip denetimi ihlal 0, sembol şeritleri 24, maskot durumları, geçiş filmi, boşta hareket, görüntü ölçüsü kırmızı bayrak 0).
- `node tools/ses-denetim.js`: kırmızı 0 (oyun 81 dosya, UI 37 dosya; sarılar `qa/ses/`). Ses harcaması 3.160 / 4.000 kredi.
- Tahta + çerçeve (lamba) pencere yüksekliğinin **%83,6**'sı (yatay, 5 boyut), çerçeve barın üstünde bitiyor (`qa/kanit/olcum.md`).
- Kare süresi (`Sahne.istatistik()`, başsız Edge, yazılım çizimi, makine başka testlerle doluyken): boşta 60 fps (p95 19,2 ms,
  en kötü 28 ms); büyük kazanç turu 59,5 fps (p95 19,7 ms, en kötü 65 ms).
- Engine öz denetimi `qa/AI-REVIEW.md`: 35 PASS, **0 FAIL**, 6 insan bakmalı (görsel benzerlik, gerçek cihaz, popout boyutları).
- Kanıt kareleri: `orkestra/kanit02/BG28-maskot.jpg`, `BG28-bosta.jpg`, `BG28-kazanc.jpg`, `BG28-mystery.jpg`.
- v0.2.0 uç ölçümü (`qa/kanit/uc-olcum.json`): girişler, 9 maskot pozu ve para (tabela ↔ bar) 1920x990 ve 390x844'te her 50 ms:
  ekran dışı 0, bar altı 0, ipucu üstü 0, maskot ihlali 0, tabela/bar farkı 0. Kırpım seti `orkestra/kanit03/BG28-kirpim-v3/`
  (1920x990 53 kare, 390x844 51 kare, `LISTE.txt`; bonus toplam sahnesi giriş/sayım/duruş/taban + tavanlı turda MAX WIN;
  büyük kazanç ve bonus toplamı kareleri kit 0.3.6 ile v4 setinde yeniden çekildi). `qa/dev/anatomi.js`: her pozda kol 2, el 2, kopuk yok, ağız örtülü.

## Test edilmeyenler
- Gerçek Stake RGS'i ve Studio oynatıcısı; gerçek telefon, Safari/Firefox; görünür (GPU'lu) pencerede kare hızı.
- Sesler kulakla dinlenmedi (yalnız `tools/ses-denetim.js` ölçümü).
- Mağaza kapağı Studio editöründe kurulmadı.
