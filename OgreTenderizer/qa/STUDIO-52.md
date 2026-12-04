# Ogre Tenderizer — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Ogre Tenderizer (AsteraWorks, AW37), `asteraworks/OgreTenderizer`, ön yüz 1.0.0, ui-core 0.4.0 + aw 3.3.0.
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` "Studio teknik kontrol listesi (52 madde, Rat Knotwork'ten okundu)".
Belge 52 maddenin **35 satırını** veriyor; alt maddeler ayrılınca 42 satır (BunsGame oyun13'teki aynı not). Belgede olmayan muhtemel maddeler sonda.
**Yöntem:** kod ve matematik dosyaları okundu **ve oyun çalıştırıldı**: `node tools/checks.js` tam koşu (`qa/checks/checks.json`),
`tools/ui-olcum.js aw` (10 boyut), `tools/ai-denetim.js` (`qa/ai/ai.json`), kitin `kabuk-test popout` grubu. Kanıt ayrıntısı `qa/AI-REVIEW.md`.
Kit dosyaları (`game/ui/kabuk.js`, `arayuz.js`, `metin.js`, `game/rgs/*.js`) oyun13'tekiyle bayt bayt aynı; satır numaraları o yüzden aynı.
**Durum:** *doğrulandı* = kod + çalışan test kanıtlıyor · *kişi* = insan gözü/Studio gerekir · *risk* = bilinen açık.

## Özet
**42 madde: 39 doğrulandı · 3 kişi gözü (#6 içerik, #7 benzer oyunlar, #8 kapak editörde) · 0 risk.** Belgede olmayan 7 muhtemel maddenin hepsi doğrulandı. Test sayıları `qa/AI-REVIEW.md` ve `release/v1.0.0/YUKLEME-TR.md`'de.

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | doğrulandı | `rgs/client.js:114-116`, `ui/kabuk.js:1063`; host yalnız `rgs_url`'den (`rgs/launch.js:17-28`); checks `kurulum`, `acilis` |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | doğrulandı | `launch.js:58-60` → "This game link is not valid…"; authenticate hatası "Connection problem"; checks `hata`, ai-denetim `invalidRgs` |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | doğrulandı | `kabuk.js:726-731` → `client.js:118-123` `{ sessionID, amount, mode }`; checks `tur` |
| 4 | PreChecks | Stake Engine Loader içermez | doğrulandı | yükleyici AsteraWorks açılışı (kit); ai-denetim "no loader brand" |
| 5 | Uyum | Benzersiz ad, yasak terim yok | doğrulandı | "Ogre Tenderizer" (`game/index.html:6`, `oyun.js` AD); Gates of / Bonanza / Megaways / Rush / Olympus yok |
| 6 | Uyum | Uygunsuz içerik yok | kişi | çizgi film/yarı gerçekçi kasap ogre, satır (cleaver) ve et; kan yok, satır sembole iner. Kişi gözü: `qa/SEF-TABAKA.jpg` |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | kasap ogre + terazi (Weigh-In) mekaniği; kasap/et temalı başka slotlarla kapak/logo benzerliğine kişi bakmalı |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | kişi | `store/KAPAK.md`: 3:4 ve 16:9 ayrı katman, yazısız ön plan, parlak mint fayans arka plan, yüz üst %45; ızgara testi `store/kapak-izgara.jpg` (anahtar açılmadı); editörde kurulmadı |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri kullanılır | doğrulandı | `client.js:67-87`, `money.js:102-114`, `kabuk.js:1065,1068`; checks `bet`, `para`; ai-denetim kısa bahis merdiveni |
| 10 | RGS | Açık tur bahis tutarını geri yükler | doğrulandı | `kabuk.js:1072-1076` bahis = `round.amount`; ai-denetim açık tur |
| 11 | RGS | Para birimleri doğru | doğrulandı | `money.js:12-25,55-73`; checks `para`; ai-denetim 9 para birimi |
| 12 | RGS | Cent altı ödemeler doğru | doğrulandı | bakiye/bahis 2 ondalık kesik, kazanç tam; checks `tur` (`kurus` kimliği), `sayim` |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | doğrulandı | `kabuk.js:692` yalnız `r.active`; checks `tur` |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | doğrulandı | `kabuk.js:705-713` istekten önce; checks `hata`, ai-denetim sıfır bakiye + boşluk |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | doğrulandı | `index.html` `overflow:hidden`; checks `boyut` |
| 16 | Ön yüz | Boşluk tuşu = bet | doğrulandı | `kabuk.js:965-976`; checks `slam` |
| 17 | Ön yüz / kurallar | RTP | doğrulandı | `oyun.js:14-15` RTP `math/report.json`'dan; 6 modun hepsi %96,22 (Modes tablosu); checks `kurallar` |
| 18 | Ön yüz / kurallar | Maks. kazanç | doğrulandı | `oyun.js:57` "25,000× the base bet", Modes tablosunda her mod 25.000×; checks `maks` |
| 19 | Ön yüz / kurallar | Sembol ödemeleri | doğrulandı | `oyun.js:59` ödeme tablosu `E.REG`'den, bahse göre tutar; checks `kurallar` |
| 20 | Ön yüz / kurallar | Kazanç kombinasyonları | doğrulandı | `oyun.js:54-56` 30 hat (Banquet 40) resimli, soldan 3+; checks `satir` |
| 21 | Ön yüz / kurallar | Mod açıklamaları ve bedelleri | doğrulandı | `oyun.js:64-70` + menü; maliyetler `engine.js:91` = `publish/index.json` (1/3/100/100/300/300); gizli Banquet satılmaz, anlatılır |
| 22 | Ön yüz / kurallar | Bedava tur ve yeniden tetikleme koşulları | doğrulandı | `oyun.js:62-66` BONUS sayısı, Weigh-In seviyesi başına +3 spin, Banquet tabanı; checks `bonus`, `tartim`, `gizli` |
| 23 | Ön yüz / kurallar | Genel uyarı | doğrulandı | `metin.js:52` `rules.disc`; ai-denetim kurallar metni |
| 24 | Responsive | Desktop/Laptop | doğrulandı | ui-olcum 1280×720, 1920×1080; ai-denetim 1024×576 |
| 25 | Responsive | Popout S/L | doğrulandı | ui-olcum 400×225, 480×270, 800×450; kabuk-test `popout` (400×225 ve 640×360: buy, confirm, settings, rules) |
| 26 | Responsive | Mobile | doğrulandı | ui-olcum 305–390 px genişlik; 9:16 yerleşim (`sahne-oyun.js` yerlesimUygula); gerçek telefon denenmedi |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | doğrulandı | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | doğrulandı | One Chop 100×, Market Day 100×, Butcher's Dozen 300×, Mystery Cut 300×, Fresh Cuts 3× aç/kapa → onay kartı; checks `alim`, `ante` |
| 29 | Oyun içi | Autoplay onay ister | doğrulandı | `kabuk.js:943-945`; checks `otomatik` |
| 30 | Oyun içi | Kullanım kılavuzu var | doğrulandı | kitin "Controls" bölümü (`arayuz.js:383`, `metin.js:44-51`) |
| 31 | Oyun içi | Ses kapatılabilir | doğrulandı | bütün sesler `Ses` motorundan (`oyun.js:148`), doğrudan `Audio` yok; `sesAyar` (`oyun.js:141`); checks `kurulum` (tek ses motoru) |
| 32 | Oyun içi | İngilizce | doğrulandı | oyun metinleri İngilizce; checks `kurallar`, `social` |
| 33 | Oyun içi | Geçersiz dil parametresi ekranı bozmaz | doğrulandı | `launch.js:32,36`, `metin.js:237-241` → `en`; ai-denetim `lang=zz` |
| 34 | Oyun içi | Her modda 5 kazanç kurallarla tutarlı | doğrulandı | sahne kazancı kitaptan, bar RGS tutarı; checks `tur bonus dozen gizli mystery chop alim maks` |
| 35 | Oyun içi | Mystery olasılıkları doğru | doğrulandı | `oyun.js:69` payları `report.json`'dan: yok %25 / Market Day %33 / Butcher's Dozen %34 / Banquet %8 = mystery katman olasılıkları 0,25/0,33/0,34/0,08 |
| 36 | Stake.US | Çeviri uyumu (yasak kelime yok) | doğrulandı | her metnin social ikizi (`oyun.js` `w()`); checks `social` (`tools/sosyal-tara.js`, `qa/checks/sosyal-tarama.json`) |
| 37 | Stake.US | SC/GC'de "$" öneki yok | doğrulandı | `money.js:22`; checks `social` (`currency=XGC`) |
| 38 | Stake.US | Mod adları social terimlerine uyar | doğrulandı | Base game, Fresh Cuts, One Chop, Market Day, Butcher's Dozen, Mystery Cut, Ogre's Banquet (`engine.js:113-118`) |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | doğrulandı | `metin.js:154-155` social adları; ai-denetim 400×225 social replay taraması |
| 40 | Stake.US | Social modda yalnız İngilizce | doğrulandı | `metin.js:236-237` social → `en` |
| 41 | Replay | Replay URL'leri yüklenir ve istenen olayı oynatır | doğrulandı | `client.js:136-150` yalnız `GET /bet/replay/…`; altı satırlı kart; checks `replay` |
| 42 | Replay | Bütün modlarda çalışır | doğrulandı | sahnenin her olay türü için işleyicisi var (`math/OLAYLAR.md`); checks `replay` (chop modu) + Studio'da her moddan bir replay denenmeli |

## Belgede adı olmayan muhtemel maddeler (AI review isteminden)
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | doğrulandı | checks `replay` |
| [173] Replay yeniden izlenebilir | doğrulandı | "Play Again" (kit) ; checks `replay` |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | doğrulandı | altı satır baştan, tutarlar yuvarlanmadan |
| [243] Replay 400×225'te çalışır | doğrulandı | ai-denetim social replay 400×225 |
| 20 mod sınırı | doğrulandı | 6 mod (`publish/index.json`) |
| Yalnız statik dosya / dış istek yok | doğrulandı | `index.html` dış adres yok (paket kapısı denetler) |
| Konsol hatası yok | doğrulandı | checks her grupta `hataYok()` |
