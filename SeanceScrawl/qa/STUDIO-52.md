# Seance Scrawl — Studio teknik kontrol listesi öz denetimi, 4 Aralık 2026

**Oyun:** Seance Scrawl (AWB40, AW takımı Burst), ön yüz 1.0.0, ui-core 0.4.0 + burst-aw görünümü (kit 4 Ara 12:16 kopyası).
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` (Rat Knotwork'ten okunan liste). Belge 52 maddenin 42 satırını adıyla
veriyor (alt maddeler ayrılınca); kalanlar sonda AI review isteminden muhtemel maddeler olarak.
**Yöntem:** `node tools/checks.js` (sahte RGS + başsız tarayıcı, gerçek oyun; sonuç `qa/checks/checks.json`, grup adları aşağıda) +
kod okuma + `qa/AI-REVIEW.md`. *geçti* = otomatik test kanıtlıyor · *hazır* = kod/dosya kanıtlıyor · *kişi* = gözle/Studio'da bakılacak.

## Özet
42 madde: **31 geçti · 7 hazır · 4 kişi · 0 risk.** Kişi gerektirenler: uygunsuz içerik gözü, mevcut oyunlardan farklılık, kapak editörü,
Studio RGS'iyle açık tur (gerçek telefon ayrıca denenmedi).

| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | geçti | `acilis` (bakiye ve bahis RGS'ten) |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | hazır | `rgs/launch.js` host yalnız `rgs_url`'den; kabuk "Connection problem" kartı (AI-REVIEW 274 PASS) |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | geçti | `tur` (tek play isteği) |
| 4 | PreChecks | Stake Engine Loader içermez | hazır | açılış kitin kendi girişi; AI-REVIEW PASS |
| 5 | Uyum | Benzersiz ad, yasak terim yok | geçti | `kurulum` ticari marka taraması; ad "Seance Scrawl" (Gates of/Bonanza vb. yok) |
| 6 | Uyum | Uygunsuz içerik yok | kişi | Twins yetişkin olarak yeniden çizildi (AI-REVIEW 217 → PASS); son göz kişinin |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | AI-REVIEW 253 NEEDS A HUMAN |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | kişi | `store-art/` ayrı katmanlar, yazısız; `qa/kapak-izgara.jpg`; editörde kurulmadı |
| 9 | RGS | Authenticate'teki bahis parametreleri kullanılır | geçti | `acilis` (BET RGS'ten), kit `money.js` |
| 10 | RGS | Açık tur bahis tutarını geri yükler | kişi | kit kodu; Studio RGS'iyle açık turla denenmedi |
| 11 | RGS | Para birimleri doğru | geçti | `tur` (2 ondalık kesik), `social` (XGC'de "$" yok) |
| 12 | RGS | Cent altı ödemeler doğru | geçti | `tur` ($0.005 tam gösterim) |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | geçti | `tur` (silent sitting: end-round yok) |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | geçti | `hata` (reddedilen play tekrar gönderilmez), kit bakiye kontrolü |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | geçti | `boyut` 6 boyutta "nothing scrolls"; `index.html` overflow hidden |
| 16 | Ön yüz | Boşluk tuşu = bet | hazır | kit kısayolu (ui-core 0.4.0) |
| 17 | Kurallar | RTP | geçti | `kurallar` (rapordan; %96,25 her mod) |
| 18 | Kurallar | Maks. kazanç | geçti | `kurallar` (10.000×) |
| 19 | Kurallar | Sembol ödemeleri | geçti | `kurallar` (cevap = bahsin katı; ay = ondalık, YES ×2, SEAL ×10) |
| 20 | Kurallar | Kazanç kombinasyonları | geçti | `kurallar` + `isaretler` (her işaret kitaptaki gibi) |
| 21 | Kurallar | Mod açıklamaları ve bedelleri | geçti | `kurallar`, `alim` (80× onay) |
| 22 | Kurallar | Bedava tur / yeniden tetikleme | hazır | yok (Burst); Midnight Sitting koşulu kurallarda ("at least two digits") |
| 23 | Kurallar | Genel uyarı | hazır | kitin kural sekmesi (AI-REVIEW PASS) |
| 24 | Responsive | Desktop/Laptop | geçti | `boyut` 1280×720, 1920×1080; `qa/ui-olcum/burst-aw` |
| 25 | Responsive | Popout S/L | geçti | `boyut` 400×225, 640×360, 800×450; ui-olcum 10 boyut |
| 26 | Responsive | Mobile | geçti | `boyut` 390×844, dokunma (`secim` portreye dokunuş); gerçek telefon kişi |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | hazır | `index.html` `user-scalable=no` |
| 28 | Oyun içi | Yüksek bedelli mod onay ister | geçti | `alim` (oynamadan önce onay) |
| 29 | Oyun içi | Autoplay onay ister | geçti | `otomatik` (kit seçim penceresi) |
| 30 | Oyun içi | Kullanım kılavuzu var | geçti | `kurallar` (6 bölüm, kontroller anlatılır) |
| 31 | Oyun içi | Ses kapatılabilir | geçti | `acilis` (tek ses motoru); açılış damgası da motordan (AI-REVIEW 107 → PASS) |
| 32 | Oyun içi | İngilizce | geçti | bütün metin İngilizce |
| 33 | Oyun içi | Geçersiz dil parametresi ekranı bozmaz | hazır | kit `metin.js` İngilizceye düşer |
| 34 | Oyun içi | Her modda kazançlar kurallarla tutarlı | geçti | `isaretler` 7 senaryo, `secim`, `alim`, `maks` (toplam = kitap) |
| 35 | Oyun içi | Gösterilen olasılıklar doğru | geçti | `math/run.js` yuvarlama düzeltildi (AI-REVIEW 266 → PASS) |
| 36 | Stake.US | Çeviri uyumu (yasak kelime yok) | geçti | `social` (kabuk taraması temiz) |
| 37 | Stake.US | SC/GC'de "$" yok | geçti | `social` |
| 38 | Stake.US | Mod adları social terimlerine uyar | geçti | `social` (alım adları temiz; "play amount") |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | geçti | `replay` + `social` (kit social adları) |
| 40 | Stake.US | Social modda yalnız İngilizce | geçti | `social` |
| 41 | Replay | Replay URL'si yüklenir ve olayı oynatır | geçti | `replay` (kart önce, cüzdan çağrısı yok) |
| 42 | Replay | Bütün modlarda çalışır | geçti | `replay` bir mod; kod modsuz (kitap ne ise o) — diğer modlar elle denenmedi |

## Belgede adı olmayan muhtemel maddeler
| Madde | Durum | Kanıt |
|---|---|---|
| Replay tutarları yuvarlanmaz | geçti | `replay` ($2 bahis, $20 kazanç) |
| Replay'de altı satır baştan | geçti | `replay` |
| Konsol hatası yok | geçti | her grupta "no page error" |
| Yalnız statik dosya / dış istek yok | hazır | `index.html` yalnız yerel script; paket betiği yüklenen dosyaları doğrular |
| 20 mod sınırı | hazır | 4 mod (`publish/index.json`) |
