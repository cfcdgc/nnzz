# Alligator Distillery — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Alligator Distillery (BunsGame, BG45), `BunsGame/oyun15`, ön yüz 1.0.0, ui-core 0.4.0 + buns 3.3.0.
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` (Rat Knotwork'ten okunan liste). Belge 52 maddenin 42 satırını
veriyor (alt maddeler ayrılınca); adı olmayan maddeler için AI review istemindeki eşleri sonda.
**Yöntem:** kod + tam davranış koşusu `qa/checks/checks.json` (gerçek sahne, sahte RGS; tam koşu 2026-12-04 18:46 UTC, **205 kontrol, 0 hata**), kitin
kabuk-test'i (`studio-kit/kits/ui-core/qa/kabuk/ozet-buns.txt`, 479/479; `game/ui` ve `game/rgs` dosyaları kit ve oyun14 ile SHA-256'da
bayt bayt aynı), `qa/ui-olcum/buns/`, `qa/ses/`. oyun15'in `checks.js`'inde `inceleme` ve `popout` grupları yok. Ayrıntı `qa/AI-REVIEW.md`.
**Durum:** *hazır* = kod ve koşu kanıtlıyor · *kişi* = Studio'da ya da gözle/telefonla bakılmalı · *risk* = bilinen sorun.

## Özet
**42 madde: 36 hazır · 6 kişi · 0 risk.** İlk yazımdaki iki risk (social yasak kelime PAY / PAYS / PAYING) metinler düzeltilerek kapandı.

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | hazır | grup `acilis` "balance and bet come from the RGS" (tam koşu 205/0) |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | hazır | kit `launch.js` (oyun14'te [274] koşuldu); kabuk-test `acilis` "invalid launch: fatal card", `hata` "authenticate fails" |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | hazır | grup `tur` (tam koşu 205/0); 15 olay türünün işleyicisi `sahne-oyun.js:641` |
| 4 | PreChecks | Stake Engine Loader içermez | hazır | `game/`'de loader / "powered by stake" yok; açılış kitin giriş ekranı |
| 5 | Uyum | Benzersiz ad, yasak terim yok | hazır | "Alligator Distillery" |
| 6 | Uyum | Uygunsuz içerik yok | kişi | moonshine (alkol) teması, timsahın sırtında çifte tüfek; resimlere kişi bakmalı |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | Pressure Boil (kapak kalkar, 7×6 → 7×8, gösterge ×500) + Heat termometresi; benzer oyun kıyası kişide |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | hazır | `store/`: parlak `bg-*` + şeffaf `fg-3x4.png` 1224×1632, `fg-16x9.png` 1920×1080, yazısız (küçük kontrol karesiyle bakıldı); ızgara `qa/kapak/izgara.jpg` |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri | hazır | kabuk-test `acilis` "bet ladder = RGS betLevels"; oyun14 [242] aynı kit |
| 10 | RGS | Açık tur bahis tutarını geri yükler | hazır | kit `kabuk.js:1072`; kabuk-test `devam` 8/8 |
| 11 | RGS | Para birimleri doğru | hazır | kit `money.js` bayt bayt aynı; kabuk-test `jpy`, `paragoster` (KWD, XGC, XSC); oyun14'te 9 para birimi |
| 12 | RGS | Cent altı ödemeler doğru | hazır | grup `tur` + `altsent`: kazanç tam, bakiye 2 ondalık kesilir (tam koşu 205/0) |
| 13 | RGS | Sıfır kazançta end-round yok | hazır | grup `tur` "losing spin: one play request, no end-round" (tam koşu 205/0) |
| 14 | RGS | Yetersiz bakiyede play yok | hazır | kabuk-test `hata` "balance below the bet: notice, no play request", `alim`, `ackapa`, `otomatik` |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | hazır | `index.html:8-9`; grup `boyut` 5 boyut (tam koşu 205/0) |
| 16 | Ön yüz | Boşluk tuşu = bet | hazır | kit `kabuk.js:1012` (`window`); kabuk-test `bayrak`, `slam` |
| 17 | Kurallar | RTP | hazır | kurallar mod tablosu: her mod %96,69 (`report.json`, `demo-pack.js` üzerinden) |
| 18 | Kurallar | Maks. kazanç | hazır | 5.000× (mod tablosu + "How to win" `oyun.js:114`); grup `maks` (tam koşu 205/0) |
| 19 | Kurallar | Sembol ödemeleri | hazır | 10 sembol × 7 küme boyu; grup `kurallar` 70 hücre |
| 20 | Kurallar | Kazanç kombinasyonları | hazır | "How to win" (`oyun.js:111-114`): 5+ küme, tumble, Pressure Boil, merdiven `E.LADDER` |
| 21 | Kurallar | Mod açıklamaları ve bedelleri | hazır | açıklama "Features"te, bedel mod tablosunda (2×, 60×, 104×, 305×, 270× = `index.json`) |
| 22 | Kurallar | Bedava tur ve yeniden tetikleme | hazır | 3/4/5+ BONUS → 10 / 12 / 10 spin, 2+ BONUS +3 (en çok 30); `E.T`'den |
| 23 | Kurallar | Genel uyarı | hazır | kit `rules.disc` (`ui/metin.js:52`), "General" bölümü |
| 24 | Responsive | Desktop/Laptop | kişi | grup `boyut` 1280×720 / 1920×1080 (tam koşu 205/0), `ui-olcum` 10 boyut (tam koşu 205/0); 1024×576 gözle bakılmadı |
| 25 | Responsive | Popout S/L | kişi | kabuk-test `popout` 112/112 (stand-in oyun, 320×180 … 1024×576); oyun15'in kendi menü metinleriyle ölçülmedi (oyun14'teki `popout` grubu bu oyunda yok) |
| 26 | Responsive | Mobile | kişi | grup `dikey` 720×1280 / 390×844, `maskot` (tam koşu 205/0); gerçek telefon denenmedi |
| 27 | Responsive | Çift dokunuş zoom kapalı | hazır | `index.html:5` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | hazır | grup `alim` (Full Boil), `onejug`, `mystery` (tam koşu 205/0); kabuk-test `ackapa` |
| 29 | Oyun içi | Autoplay onay ister | hazır | kabuk-test `otomatik` (sayı seçilmeden başlamaz); grup `otomatik` (tam koşu 205/0) |
| 30 | Oyun içi | Kullanım kılavuzu | hazır | kitin "Controls" bölümü; oyuna özel düğme yok |
| 31 | Oyun içi | Ses kapatılabilir | hazır | tek ses motoru (grup `ses` (tam koşu 205/0)); `ses-cakisma` (tam koşu 205/0); ses denetimi oyun ve arayüz paketinde kırmızı 0 (`qa/ses/ozet.json`) |
| 32 | Oyun içi | İngilizce | hazır | bütün oyun metinleri İngilizce |
| 33 | Oyun içi | Geçersiz dil ekranı bozmaz | hazır | `launch.js:32-36` → `en`; `metin.js` katmanı ham anahtar göstermez |
| 34 | Oyun içi | Kazançlar kurallarla tutarlı | hazır | `math/verify.log` "All checks passed."; grup `kurulum` (her kitap `finalWin` = `payoutMultiplier`), `tur`, `bonus`, `onejug`, `mystery`, `maks` (tam koşu 205/0) |
| 35 | Oyun içi | Mystery olasılıkları doğru | hazır | kurallar "60 / 32 / 8 %" = `report.json` `mysteryOutcomes` 0,60 / 0,32 / 0,08 |
| 36 | Stake.US | Yasak kelime yok | hazır | metinler düzeltildi; grup `social`, `sosyal` (816 metin) temiz (tam koşu 205/0) |
| 37 | Stake.US | SC/GC'de "$" yok | hazır | oyun metinlerinde `$` yok; grup `sosyal` XGC (tam koşu 205/0) |
| 38 | Stake.US | Mod adları social | hazır | Base game, Swamp Fire, One Jug, Full Boil, Bayou Proof, Mystery Jug |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | hazır | replay kartı kit social adları; oyun bilgisi ve Hundred Proof metni düzeltildi; grup `social` replay kartı (tam koşu 205/0) |
| 40 | Stake.US | Social modda yalnız İngilizce | hazır | kit `metin.js` social → `en`; kabuk-test `social` "no language switch" |
| 41 | Replay | Replay URL'leri yüklenir ve oynar | hazır | grup `replay` (tam koşu 205/0); kabuk-test `replay` 18/18 |
| 42 | Replay | Bütün modlarda çalışır | kişi | mod adı ve maliyet çarpanı replay yanıtından; yalnız base replay'i koşuldu, diğer modlar Studio'da |

## Belgede adı olmayan muhtemel maddeler
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | hazır | kit `launch.js`; kabuk-test "replay link without amount / currency: 1.00 USD" |
| [173] Replay yeniden izlenebilir | hazır | kabuk-test `replay` "Play Again plays it again" |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | hazır | grup `replay` "six rows" (tam koşu 205/0) |
| [243] Replay 400×225 | kişi | kabuk-test `popout` "replay card 400x225" yeşil; oyunda gözle bakılmadı |
| 20 mod sınırı | hazır | 6 mod |
| Yalnız statik dosya | hazır | `game/`'de dış adres yok |
| Konsol hatası yok | hazır | her grupta "no page error" (tam koşu 205/0) |
| Buns oynaklık Low (taban std ≤ 7,5) | hazır | `math/report.json` `studioVolatility.baseStdX` 6,17 (sınır 7,5), `math/oynaklik.json` |
| Maskot eklemleri | hazır | `qa/eklem/eklem.txt`: gator 108 poz, 0 kırmızı, 0 sarı; klip denetimi `qa/kanit/klip-denetim.txt` PASS |
