# Banshee Keening — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Banshee Keening (AsteraWorks, AW42), `asteraworks/BansheeKeening`, ön yüz 1.0.0, ui-core 0.4.0 + aw 3.3.0.
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` "Studio teknik kontrol listesi (52 madde, Rat Knotwork'ten okundu)".
Belge 52 maddenin 35 satırını veriyor; alt maddeler ayrılınca 42 satır (Ogre Tenderizer / BunsGame oyun13 ile aynı not).
**Yöntem:** kod ve matematik dosyaları okundu **ve oyun çalıştırıldı**: `node tools/checks.js` tam koşu (`qa/checks/checks.json`),
`tools/ui-olcum.js aw` (10 boyut), `tools/ai-denetim.js` (`qa/ai/ai.json`), kitin `kabuk-test popout` grubu. Kanıt ayrıntısı `qa/AI-REVIEW.md`.
**Durum:** *doğrulandı* = kod + çalışan test kanıtlıyor · *kişi* = insan gözü/Studio gerekir · *risk* = bilinen açık.

## Özet
42 satırın **39'u doğrulandı**, 3'ü kişi bakışı ister (6 uygunsuz içerik, 7 farklılık, 8 kapak kuralları), **0 risk**. Davranış testleri tam koşu **175/175** (`qa/checks/checks.json`, 4 Aralık 17:35), AI review öz denetimi **0 FAIL** (`qa/AI-REVIEW.md`), ses çakışması 5 senaryoda ihlalsiz (`qa/ses/cakisma.json`). Studio'da bakılacaklar: her moddan bir replay (42), gerçek telefon (26), kapak editörde (8).

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | doğrulandı | kit `rgs/client.js`, `ui/kabuk.js`; host yalnız `rgs_url`'den (`rgs/launch.js`); checks `kurulum`, `acilis` |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | doğrulandı | `launch.js` → "This game link is not valid…"; ai-denetim `invalidRgs`; checks `hata` |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | doğrulandı | `{ sessionID, amount, mode }`; checks `tur` (tek `/wallet/play`) |
| 4 | PreChecks | Stake Engine Loader içermez | doğrulandı | yükleyici AsteraWorks açılışı (kit); ai-denetim "no loader brand" |
| 5 | Uyum | Benzersiz ad, yasak terim yok | doğrulandı | "Banshee Keening" (`game/index.html:6`, `oyun.js` AD); Gates of / Bonanza / Megaways / Xways / & yok |
| 6 | Uyum | Uygunsuz içerik yok | kişi | yarı gerçekçi hayalet kadın (banshee), çığlık; kan, şiddet yok. Kişi gözü: `qa/SEF-TABAKA.jpg` |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | banshee teması nadir; yürüyen hayalet sütun + gül pencere çarpanı. Kapak/logo benzerliğine kişi bakmalı |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | kişi | `store/KAPAK.md`: 3:4 ve 16:9 ayrı katman, yazısız şeffaf ön plan, parlak ay ışıklı turkuaz deniz arka planı; ızgara `store/kapak-izgara.jpg` (anahtar açılmadı); editörde kurulmadı |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri kullanılır | doğrulandı | kit `client.js`, `money.js`; checks `bet`, `para`; ai-denetim kısa bahis merdiveni |
| 10 | RGS | Açık tur bahis tutarını geri yükler | doğrulandı | kit: bahis = `round.amount`; ai-denetim açık tur |
| 11 | RGS | Para birimleri doğru | doğrulandı | checks `para` (BTC 6 ondalık); ai-denetim 9 para birimi |
| 12 | RGS | Cent altı ödemeler doğru | doğrulandı | bakiye/bahis 2 ondalık kesik, kazanç tam; checks `tur` (`kurus`), `sayim`; yol tutarları binde birlik tam (`SO.paraMilli`) |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | doğrulandı | checks `tur` (kayıpta 0, kazançta 1 end-round) |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | doğrulandı | kit istekten önce denetler; checks `hata`, ai-denetim sıfır bakiye + boşluk |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | doğrulandı | `index.html:8-9` `overflow:hidden`; checks `boyut` |
| 16 | Ön yüz | Boşluk tuşu = bet | doğrulandı | kit; ai-denetim `space` |
| 17 | Ön yüz / kurallar | RTP | doğrulandı | RTP `math/report.json`'dan (`oyun.js` `rtp()`); 6 modun hepsi %96,22 (Modes tablosu); checks `kurallar` |
| 18 | Ön yüz / kurallar | Maks. kazanç | doğrulandı | "25,000× the bet in every mode" (`oyun.js` feat), Modes tablosunda her mod 25.000× (`motor.WINCAP`); checks `maks` |
| 19 | Ön yüz / kurallar | Sembol ödemeleri | doğrulandı | `oyun.js` `odemeTablosu`: 9 sembol × 6/5/4/3 makara, yol başı tutar güncel bahisle tam hassasiyet; checks `kurallar`, `social` (aynı tablo) |
| 20 | Ön yüz / kurallar | Kazanç kombinasyonları | doğrulandı | "6 reels of 5-6-6-6-6-5 cells, 32,400 ways … 3 or more adjacent reels from the leftmost reel"; Wild, The Keen, gül pencere ayrı paragraflar |
| 21 | Ön yüz / kurallar | Mod açıklamaları ve bedelleri | doğrulandı | Omen 3×, One Scream 100×, Wake 100×, Storm of Wails 300×, Mystery Omen 300× = `engine.js:86` = `publish/index.json`; gizli The Last Keen satılmaz, anlatılır |
| 22 | Ön yüz / kurallar | Bedava tur ve yeniden tetikleme koşulları | doğrulandı | 3/4/5 BONUS → Wake / Storm / Last Keen; +5 spin, en çok 40; gül ×2/×3; Last Keen en az 300× + ek spin; checks `bonus`, `storm`, `gizli` |
| 23 | Ön yüz / kurallar | Genel uyarı | doğrulandı | kit `rules.disc` (Malfunction voids…); ai-denetim kurallar metni |
| 24 | Responsive | Desktop/Laptop | doğrulandı | ui-olcum 1280×720, 1920×1080; ai-denetim 1024×576 |
| 25 | Responsive | Popout S/L | doğrulandı | ui-olcum 400×225, 480×270, 800×450; kabuk-test `popout` (400×225 ve 640×360: buy, confirm, settings, rules) |
| 26 | Responsive | Mobile | doğrulandı | ui-olcum 305–390 px genişlik; 9:16 yerleşim (`sahne-oyun.js` yerlesimUygula); gerçek telefon denenmedi |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | doğrulandı | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | doğrulandı | One Scream 100×, Wake 100×, Storm 300×, Mystery Omen 300×, Omen 3× aç/kapa → onay kartı; checks `alim`, `ante`, `scream`, `mystery` |
| 29 | Oyun içi | Autoplay onay ister | doğrulandı | kit autoplay paneli; checks `otomatik` |
| 30 | Oyun içi | Kullanım kılavuzu var | doğrulandı | kitin "Controls" bölümü |
| 31 | Oyun içi | Ses kapatılabilir | doğrulandı | bütün sesler `Ses` motorundan (`oyun.js` sesKur), doğrudan `Audio` yok; `sesAyar`; checks `acilis` (tek ses motoru) |
| 32 | Oyun içi | İngilizce | doğrulandı | oyun metinleri İngilizce; checks `kurallar`, `social` |
| 33 | Oyun içi | Geçersiz dil parametresi ekranı bozmaz | doğrulandı | kit → `en`; ai-denetim `lang=zz` |
| 34 | Oyun içi | Her modda kazanç kurallarla tutarlı | doğrulandı | sahne kazancı kitaptan, bar RGS tutarı; checks `tur keen bonus storm gizli mystery scream sifir alim maks` |
| 35 | Oyun içi | Mystery olasılıkları doğru | doğrulandı | paylar `report.json`'dan: yok %25 / Wake %33 / Storm %34 / Last Keen %8 = katman olasılıkları 0,25/0,33/0,34/0,08; kart yok, sonuç BONUS sayısıyla (checks `mystery`) |
| 36 | Stake.US | Çeviri uyumu (yasak kelime yok) | doğrulandı | her metnin social ikizi (`oyun.js` `w()`); checks `social` (`tools/sosyal-tara.js`, `qa/checks/sosyal-tarama.json`, `Kabuk.sosyalTara` temiz) |
| 37 | Stake.US | SC/GC'de "$" öneki yok | doğrulandı | checks `social` (`currency=XGC`) |
| 38 | Stake.US | Mod adları social terimlerine uyar | doğrulandı | Base game, Omen, One Scream, Wake, Storm of Wails, Mystery Omen, The Last Keen (`engine.js:99-107`) |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | doğrulandı | ai-denetim 400×225 social replay taraması (One Scream) |
| 40 | Stake.US | Social modda yalnız İngilizce | doğrulandı | kit social → `en` |
| 41 | Replay | Replay URL'leri yüklenir ve istenen olayı oynatır | doğrulandı | yalnız `GET /bet/replay/…`; altı satırlı kart; checks `replay` |
| 42 | Replay | Bütün modlarda çalışır | doğrulandı | sahnenin her olay türü için işleyicisi var (`math/OLAYLAR.md`, `sahne-oyun.js` OLAY); checks `replay` (base, social omen) + Studio'da her moddan bir replay denenmeli |

## Belgede adı olmayan muhtemel maddeler (AI review isteminden)
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | doğrulandı | checks `replay` |
| [173] Replay yeniden izlenebilir | doğrulandı | "Play Again" (kit); checks `replay` |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | doğrulandı | altı satır baştan, tutarlar yuvarlanmadan |
| [243] Replay 400×225'te çalışır | doğrulandı | ai-denetim social replay 400×225 |
| 20 mod sınırı | doğrulandı | 6 mod (`publish/index.json`) |
| Yalnız statik dosya / dış istek yok | doğrulandı | `index.html` dış adres yok (paket kapısı denetler) |
| Konsol hatası yok | doğrulandı | checks her grupta `hataYok()` |
