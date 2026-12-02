# Genie Loophole v0.1.0 (BG28, BunsGame): yükleme notu

Paket: `release/v0.1.0/` (`manifest.json`, ön yüz / matematik / mağaza zipleri). Studio'ya yükleme ve incelemeye gönderme
şefin/sahibin işi; kural gereği sahip önce Studio'da kendisi oynar (bu ajan yüklemedi, göndermedi, commit etmedi).

## Ne yüklenecek
- **Matematik** (`release/v0.1.0/math/`): `index.json`, 6 mod (`base`, `rubthelamp`, `onewish`, `threewishes`, `masterwish`,
  `mysterylamp`) için `lookUpTable_<mod>_0.csv` + `books_<mod>.jsonl.zst`. RTP her modda %96,69, maks. 5.000×.
  Doğrulama `math/validation.json` (`verify.js` tam doğrulama, geçti). Studio oynaklığı yerel taklitte 5,858 (düşük).
- **Ön yüz** (`release/v0.1.0/frontend/`): `index.html` kökte. Yalnız tam davranış koşusunda yüklenen dosyalar + `assets/art/sym`,
  `assets/art/bonus` (kurallar sayfası resimleri).
- **Mağaza** (`store/`): 3:4 ve 16:9 arka plan + ön plan katmanları (başlık yok; editör ekler).

## Mod adları (oyunda, replay'de, index.json'da aynı)
Base · Rub the Lamp (`rubthelamp`, 2×, aç/kapa) · One Wish (`onewish`, 100×, aç/kapa) · Three Wishes (`threewishes`, 100×, alım) ·
Master Wish (`masterwish`, 300×, alım) · Mystery Lamp (`mysterylamp`, 300×, aç/kapa; %60 Three Wishes / %32 Master Wish /
%8 Unbottled). Unbottled gizli, satın alınamaz.

## Replay için örnek kimlikler (`math/validation.json` → `examples`)
base: kayıp 6, kazanç 1, Three Wishes 10000001, Master Wish 20000001, Unbottled 30000001, sözleşme tabanı 30000024,
maks. kazanç 10151382 · rubthelamp: maks. 20004148 · onewish: maks. 49557 · threewishes: maks. 66920 · masterwish: maks. 2263 ·
mysterylamp: Three 1, Master 10000001, Unbottled 20000001, maks. 49302.

## Test sonuçları
- `node tools/checks.js` tam koşu: **107 kontrol, 0 hata** (gerçek sahne, sahte RGS; social grubu: Game Info bölüm bölüm normalle aynı,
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

## Test edilmeyenler
- Gerçek Stake RGS'i ve Studio oynatıcısı; gerçek telefon, Safari/Firefox; görünür (GPU'lu) pencerede kare hızı.
- Sesler kulakla dinlenmedi (yalnız `tools/ses-denetim.js` ölçümü).
- Mağaza kapağı Studio editöründe kurulmadı.
