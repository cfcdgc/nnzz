# Chameleon Showcase — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Chameleon Showcase (BunsGame, BG36), `BunsGame/oyun12`, ön yüz 1.0.0, ui-core 0.4.0 + buns 3.3.0.
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` "Studio teknik kontrol listesi (52 madde, Rat Knotwork'ten okundu)".
Belge 52 maddenin adını değil, 42 satırını veriyor (oyun13'ün notu); aşağıda o 42 satır + AI review isteminden muhtemel eksikler.
**Yöntem:** oyun çalıştırıldı. `tools/checks.js` tam koşu 99/0 (`qa/checks/checks.json`, son hal), `tools/popout-oyun.js` (`qa/popout/`),
`tools/ui-olcum.js buns` (`qa/ui-olcum/buns/`), `tools/kanit.js` (`qa/kanit/`). Ayrıntılı kanıt `qa/AI-REVIEW.md`.
**Durum:** *hazır* = test ya da dosya kanıtlıyor · *kişi* = göz/karar ya da gerçek cihaz gerekli · *risk* = bilinen sorun.

## Özet
**42 madde: 38 hazır · 4 kişi · 0 risk** (popout, ui-olcum ve kanıt sonuçları aşağıdaki "Son koşu" bölümünde).

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | hazır | `rgs/client.js:115`; `checks acilis` bakiye ve bahis RGS'ten |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | hazır | `rgs/launch.js:59` → `ui/kabuk.js:1028` hata ekranı; yedek host yok |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | hazır | `checks tur` 1 play; `rgs/client.js:119` `{ amount, mode }` |
| 4 | PreChecks | Stake Engine Loader içermez | hazır | `index.html:21-34` yalnız yerel dosyalar; açılış BunsGame kitinin |
| 5 | Uyum | Benzersiz ad, yasak terim yok | hazır | "Chameleon Showcase"; Gates of / Bonanza / Megaways / Rush / Olympus / RTP yok |
| 6 | Uyum | Uygunsuz içerik yok | kişi | maskeli bukalemun hırsız, çekiçle cam kırma, lazer alarmı; kan/silah yok |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | "jewel heist" / dil-WILD / elmas hold & win benzeri var mı |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | hazır | `store/`: parlak arka plan `bg-3x4` 1224×1632 + `bg-16x9`, yazısız şeffaf ön plan `fg-3x4`/`fg-16x9`; ızgara `qa/kapak-izgara.jpg` (anahtar sahip cevabından önce açılmaz) |
| 9 | RGS | Authenticate'teki bahis parametreleri | hazır | kit `rgs/money.js` + `kabuk.js` yalnız `betLevels`; `checks acilis` |
| 10 | RGS | Açık tur bahis tutarını geri yükler | hazır | kit 0.4.0 `kabuk.js` `round.active` → `round.amount`, tur oynatılır, end-round (oyun13 ile aynı kit) |
| 11 | RGS | Para birimleri doğru | hazır | kit `rgs/money.js`; `checks social` XGC |
| 12 | RGS | Cent altı ödemeler doğru | hazır | `checks tur`: `$0.265` tam, bakiye `$1,000.16` (RGS 1000.165, kesilir) |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | hazır | `checks tur` kayıp spin 0 end-round |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | hazır | kit `kabuk.js` istekten önce kontrol, `ERR_IPB` (`:402`); `checks hata` reddedilen play yeniden gönderilmez |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | hazır | `index.html:8-9`; `checks boyut` 4 boyut |
| 16 | Ön yüz | Boşluk tuşu = bet | hazır | kit `kabuk.js` Space (`:407`, `:554`) |
| 17 | Kurallar | RTP | hazır | 6 modun hepsi %96,69 (`report.json`; tablolardan 96,6900 / mystery 96,6901) |
| 18 | Kurallar | Maks. kazanç | hazır | 5,000× (`E.WINCAP`), her modun tablosunda en büyük 5000× |
| 19 | Kurallar | Sembol ödemeleri | hazır | `checks kurallar` 45 hücre, bahse göre tutar |
| 20 | Kurallar | Kazanç kombinasyonları | hazır | sıra/sütun 3–7 bitişik, dil WILD'ı ×2 (`oyun.js` `kurallar` = motor `evalRuns`) |
| 21 | Kurallar | Mod açıklamaları ve bedelleri | hazır | menü + Modes tablosu; `checks alim` fiyat = bahis × maliyet |
| 22 | Kurallar | Bedava tur ve yeniden tetikleme | hazır | 3/4/5 siren → 10/12/10 spin; ek ve üst sınır `E.T`'den |
| 23 | Kurallar | Genel uyarı | hazır | `ui/metin.js:52` `rules.disc`, General bölümü, social'da da |
| 24 | Responsive | Desktop/Laptop | hazır | `checks boyut` 1280×720, 1920×1080; `ui-olcum` 1024×576 |
| 25 | Responsive | Popout S/L | hazır | `qa/popout/ozet.txt` 8 boyut (320×180 … 1024×576, dikey 225×400, 360×640): menü, BUY → onay (gerçek fare tıklaması), ayarlar, kurallar, otomatik |
| 26 | Responsive | Mobile | kişi | `checks boyut` 390×844 temiz; gerçek telefonda dokunarak denenmedi |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | hazır | `index.html:5` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | hazır | One Smash 70×, Lights Out 29×, Crown Room 93×, Mystery Case 109×: `checks alim` onay; Mystery ve Inside Job aç-kapa ilk açılışta onaylı |
| 29 | Oyun içi | Autoplay onay ister | hazır | kit panel → sayı → Start; `checks otomatik` |
| 30 | Oyun içi | Kullanım kılavuzu | hazır | kitin "Controls" bölümü; `checks social` 6 bölüm |
| 31 | Oyun içi | Ses kapatılabilir | hazır | tek motor `Ses` (`checks acilis`); kulakla dinlenmedi |
| 32 | Oyun içi | İngilizce | hazır | bütün oyun metinleri İngilizce |
| 33 | Oyun içi | Geçersiz dil parametresi | hazır | `rgs/launch.js:32-36` → `en` |
| 34 | Oyun içi | Her modda kazanç kurallarla tutarlı | hazır | `checks tur/alim/smash/maks/bonus` tutar = kitap = RGS; `math/verify.js` geçti |
| 35 | Oyun içi | Mystery olasılıkları doğru | hazır | kurallar %57 / %35 / %8 = tablo katman payları %57,00000 / %35,00000 / %8,00000 |
| 36 | Stake.US | Çeviri uyumu | hazır | `checks social` `Kabuk.sosyalTara()` temiz |
| 37 | Stake.US | SC/GC'de "$" yok | hazır | `checks social` XGC |
| 38 | Stake.US | Mod adları social | hazır | Base game, Inside Job, One Smash, Lights Out, Crown Room, Mystery Case, Blue Heart |
| 39 | Stake.US | Replay'de yasak kelime yok | hazır | kit social replay adları; `checks social` |
| 40 | Stake.US | Social modda yalnız İngilizce | hazır | kit `metin.js` social → `en` |
| 41 | Replay | Replay yüklenir ve olayı oynatır | hazır | `checks replay`: kart önce, tur sahnede, cüzdan çağrısı 0 |
| 42 | Replay | Bütün modlarda çalışır | kişi | `checks replay` bir modda; diğer modlar aynı yol (mod adı `launch.mode`'dan) — Studio'da her modla bir kez açılmalı |

## Belgede adı olmayan muhtemel maddeler
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | hazır | `rgs/launch.js:52` |
| [173] Replay yeniden izlenebilir | hazır | kit "Play Again" |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | hazır | `checks replay` altı satır |
| [243] Replay 400×225 | kişi | ui-olcum 400×225 kit kartı; bu oyunla 400×225 social replay'e gözle bakılmadı |
| 20 mod sınırı | hazır | 6 mod |
| Dış istek yok | hazır | `index.html:21-34` |
| Konsol hatası yok | hazır | her checks grubunda "no page error" |

## Son koşu (4 Aralık 2026, oyunun son hali)
| Test | Sonuç | Dosya |
|---|---|---|
| `tools/checks.js` tam koşu | **99 kontrol, 0 FAIL** (social tarama temiz, para: bakiye/bahis 2 ondalık kesilir, kazanç tam `$0.265`) | `qa/checks/checks.json` |
| `tools/ui-olcum.js buns` | 10 boyutta 820 kontrol, **0 FAIL** | `qa/ui-olcum/buns/ozet.txt` |
| `tools/popout-oyun.js` (400×225, 640×360 dahil 8 boyut) | **48 / 0** | `qa/popout/ozet.txt` |
| `tools/kanit.js` | **6/6** (denetim, şerit, maskot, geçiş, hareket, ölçüm) | `qa/kanit/kanit.json` |
| Boşta durağan blok (4 sn, 10 kare/sn) | hiç kıpırdamayan %8,5; en kötü 1 sn %10,4; **bar dışı %6,1** (≤ %12) | `qa/kanit/hareket.txt` |
| Kare hızı (başsız Edge, GPU, 1280×720) | boşta **150 fps** (p95 11,4 ms), büyük kazanç kartı + kutlama **161 fps** (p95 7,9 ms) | `qa/kanit/fps-gpu.json` |
| Tahta + çerçeve dikey payı (1280×720) | **%82,2** (≥ %74) | `checks boyut` yerleşim |
| `eklem-denetim` | kırmızı **0**, sarı 1 | `qa/eklem/eklem.txt` |
| `ses-cakisma.js` taban/mystery/mystery-slam/bonus/büyük | **0 ihlal** | `qa/ses/cakisma.json` |
| `ses-denetim` | kırmızı 0 (sarılar var) | `qa/ses/ozet.json` |
| Şef tabakası | 13 kare: karşılama, boşta, dil kazancı, Smash Round, büyük kazanç, bonus girişi, Lights Out, maskot tam boy (dinlenme, çekiç), alım menüsü, telefon, popout, kapak | `qa/SEF-TABAKA.jpg` |
| Paket | ön yüz 358 dosya 6,3 MB, matematik 13 dosya 201,2 MB, mağaza 5 dosya 15,0 MB | `release/v1.0.0/` |
