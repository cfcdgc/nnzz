# Peacock Limelight — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Peacock Limelight (BunsGame, BG43), `BunsGame/oyun14`, ön yüz 1.0.0, ui-core 0.4.0 + buns 3.3.0.
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` (Rat Knotwork'ten okunan liste). Belge 52 maddenin 42 satırını
veriyor (alt maddeler ayrılınca); adı olmayan maddeler için AI review istemindeki eşleri sonda.
**Yöntem:** kod + tam davranış koşusu `qa/checks/checks.json` (gerçek sahne, sahte RGS), `qa/ui-olcum/buns/`, `qa/ses/`. Ayrıntı `qa/AI-REVIEW.md`.
**Durum:** *hazır* = kod ve koşu kanıtlıyor · *kişi* = Studio'da ya da gözle/telefonla bakılmalı · *risk* = bilinen sorun.

## Özet
**42 madde: 37 hazır · 5 kişi · 0 risk.**

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | hazır | grup `acilis` "balance and bet come from the RGS" |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | hazır | grup `inceleme` [274] |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | hazır | grup `tur` |
| 4 | PreChecks | Stake Engine Loader içermez | hazır | grup `inceleme` [275] |
| 5 | Uyum | Benzersiz ad, yasak terim yok | hazır | "Peacock Limelight" |
| 6 | Uyum | Uygunsuz içerik yok | kişi | şovcu kostümü kapalı (şef notu 1); resimlere kişi bakmalı |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | Fan Spread + Limelight mekaniği; benzer oyun kıyası kişide |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | hazır | `store/`: parlak `bg-*` + şeffaf `fg-3x4.png` 1224×1632, `fg-16x9.png` 1920×1080, yazısız; ızgara `qa/kapak-izgara.jpg` |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri | hazır | grup `inceleme` [242] |
| 10 | RGS | Açık tur bahis tutarını geri yükler | hazır | kit `kabuk.js` (bayt bayt güncel kit, grup `kurulum`) |
| 11 | RGS | Para birimleri doğru | hazır | grup `inceleme` [219]: 9 para birimi |
| 12 | RGS | Cent altı ödemeler doğru | hazır | grup `tur`: kazanç $0.035 tam, bakiye 2 ondalık kesilir |
| 13 | RGS | Sıfır kazançta end-round yok | hazır | grup `tur` |
| 14 | RGS | Yetersiz bakiyede play yok | hazır | grup `inceleme` [222] |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | hazır | `index.html:8-9`; grup `boyut` |
| 16 | Ön yüz | Boşluk tuşu = bet | hazır | grup `inceleme` [228] |
| 17 | Kurallar | RTP | hazır | grup `inceleme` [25]: her mod %96,69 (`report.json`) |
| 18 | Kurallar | Maks. kazanç | hazır | 5.000× (grup `inceleme` [25], grup `maks`) |
| 19 | Kurallar | Sembol ödemeleri | hazır | grup `kurallar` 36 hücre, bahse göre tutar |
| 20 | Kurallar | Kazanç kombinasyonları | hazır | "How to win" bölümü, değerler motordan |
| 21 | Kurallar | Mod açıklamaları ve bedelleri | hazır | grup `inceleme` [27] (Aşama B'de Fan Dance / Grand Revue fiyatı eklendi) |
| 22 | Kurallar | Bedava tur ve yeniden tetikleme | hazır | kurallar "Features"; spin sayıları `E.T.spins` |
| 23 | Kurallar | Genel uyarı | hazır | kit `rules.disc`, "General" bölümü |
| 24 | Responsive | Desktop/Laptop | kişi | grup `boyut` 1280×720 / 1920×1080 yeşil, `ui-olcum` 10 boyut; 1024×576 gözle bakılmadı |
| 25 | Responsive | Popout S/L | hazır | grup `popout`: 400×225, 640×360, 800×450'de menü, onay, ayarlar, kurallar 12/12 |
| 26 | Responsive | Mobile | kişi | grup `boyut` 390×844 yeşil; gerçek telefon denenmedi |
| 27 | Responsive | Çift dokunuş zoom kapalı | hazır | `index.html:5` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | hazır | grup `alim` |
| 29 | Oyun içi | Autoplay onay ister | hazır | grup `inceleme` [104], `otomatik` |
| 30 | Oyun içi | Kullanım kılavuzu | hazır | kitin "Controls" bölümü |
| 31 | Oyun içi | Ses kapatılabilir | hazır | tek ses motoru (grup `acilis`); `ses-cakisma` taban/mystery/mystery-slam/bonus/buyuk ihlalsiz |
| 32 | Oyun içi | İngilizce | hazır | grup `inceleme` [240] |
| 33 | Oyun içi | Geçersiz dil ekranı bozmaz | hazır | grup `inceleme` [240] |
| 34 | Oyun içi | Kazançlar kurallarla tutarlı | hazır | grup `kurulum` (her kitap `finalWin` = `payoutMultiplier`, `verify` geçti), `tur`, `bonus`, `maks` |
| 35 | Oyun içi | Mystery olasılıkları doğru | hazır | grup `inceleme` [266] |
| 36 | Stake.US | Yasak kelime yok | hazır | grup `social` (kitin taraması 0) |
| 37 | Stake.US | SC/GC'de "$" yok | hazır | grup `social`, [219] XSC/XGC |
| 38 | Stake.US | Mod adları social | hazır | Base game, Front Row, Final Bow, Fan Dance, Grand Revue, Mystery Curtain |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | hazır | grup `inceleme` [188] 400×225 social replay |
| 40 | Stake.US | Social modda yalnız İngilizce | hazır | kit `metin.js` social → `en` |
| 41 | Replay | Replay URL'leri yüklenir ve oynar | hazır | grup `replay`, `inceleme` [171] |
| 42 | Replay | Bütün modlarda çalışır | kişi | mod adı ve maliyet çarpanı replay yanıtından; Fan Dance replay'i koşuldu, diğer modlar Studio'da |

## Belgede adı olmayan muhtemel maddeler
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | hazır | kit `launch.js` |
| [173] Replay yeniden izlenebilir | hazır | grup `inceleme` [171][173] |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | hazır | grup `replay` "six rows" |
| [243] Replay 400×225 | hazır (ölçü) | grup `inceleme`; gözle bakılmadı |
| 20 mod sınırı | hazır | 6 mod |
| Yalnız statik dosya | hazır | grup `inceleme` [275] |
| Konsol hatası yok | hazır | her grupta "no page error" |
| Buns oynaklık Low (taban std ≤ 7,5) | hazır | `math/oynaklik.json` 6,81 |
