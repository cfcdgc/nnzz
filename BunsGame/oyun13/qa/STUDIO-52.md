# Hyena Overdue — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Hyena Overdue (BunsGame, BG38), `BunsGame/oyun13`, ön yüz 1.0.0, ui-core 0.4.0 + buns 3.3.0.
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` "Studio teknik kontrol listesi (52 madde, Rat Knotwork'ten okundu)".
**Uyarı: liste orada eksik.** Belge 52 maddeyi değil, grup başlıklarıyla **35 madde satırı** veriyor (kurallar maddesi tek satırda 7 alt madde,
para birimi ile cent altı tek satırda). Alt maddeler ayrılınca **42 satır** oluyor; kalan ~10 maddenin adı belgede yok. Aşağıda yalnız belgede
yazanlar var; sonda, belgede olmayan ama AI review istemindeki (`orkestra/burst/ai-review/prompt.md`) maddelerden muhtemel eksikler ayrı listelendi.
**Yöntem:** yalnız kod ve matematik dosyaları okundu, oyun çalıştırılmadı; `qa/checks/checks.json` yok. Kanıtların ayrıntısı `qa/AI-REVIEW.md`'de.
**Durum:** *hazır* = kod/dosya kanıtlıyor, başka iş yok · *çalışırken doğrulanacak* = kod doğru ama Studio davranışa bakıyor; `tools/checks.js` grubu
ya da kişi gözü gerekli · *risk* = bilinen bir sorun ya da açık var.

## Özet
**42 madde: 17 hazır · 24 çalışırken doğrulanacak · 1 risk** (risk: #25 Popout S/L). Belgede olmayan 8 muhtemel maddede ayrıca 1 risk ([243] replay 400×225, aynı kök).

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | çalışırken doğrulanacak | `rgs/client.js:114-116`, `kabuk.js:1063`; host yalnız `rgs_url`'den (`rgs/launch.js:17-28`); grup `kurulum`, `acilis` |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | çalışırken doğrulanacak | `launch.js:58-60` → `kabuk.js:1028` "This game link is not valid…"; authenticate hatası → `kabuk.js:387-396` "Connection problem"; yedek host yok; grup `hata` |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | çalışırken doğrulanacak | `kabuk.js:726-731,674` → `client.js:118-123` `{ sessionID, amount, mode }`; grup `tur` |
| 4 | PreChecks | Stake Engine Loader içermez | hazır | "stake engine / powered by / engineLoader" yalnız kod yorumlarında (`engine.js:2`, `ui/metin.js:185`); açılış kitin kendi girişi (`oyun.js:69-77`) |
| 5 | Uyum | Benzersiz ad, yasak terim yok | hazır | "Hyena Overdue" (`index.html:6`, `oyun.js:13`); Gates of / Bonanza / Megaways / Rush / Olympus / Kraken / RTP yok |
| 6 | Uyum | Uygunsuz içerik yok | çalışırken doğrulanacak | kişi gözü: sırtlan haciz memuru, semboller, bonus amblemleri (`assets/art/**`); kodda kan/şiddet/çocuk yok |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | çalışırken doğrulanacak | kişi: haciz/çekici temalı ya da "en ucuz sembolü tahtadan çekme" mekanikli benzer oyun var mı (`engine.js:14-27`) |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | çalışırken doğrulanacak | `store/KAPAK.md`: 3:4 ve 16:9 ayrı katman, yazısız ön plan, parlak gündüz arka plan, gradyan önerisi `#8A1E1A`; ızgara testi (`kapak-izgara.jpg`) sahibin cevabını bekliyor; editörde kurulmadı |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri kullanılır | çalışırken doğrulanacak | `client.js:67-87`, `money.js:102-114` (yalnız `betLevels`), `kabuk.js:1065,1068` (`defaultBetLevel`), uçlarda +/− kapalı (`kabuk.js:368,766`), mod `maxBet` (`kabuk.js:707`); grup `kurulum` + kısa merdivenli authenticate ile elle |
| 10 | RGS | Açık tur bahis tutarını geri yükler | çalışırken doğrulanacak | `kabuk.js:1072-1076` bahis = `round.amount`, `:1093-1097` tur oynatılır, sonra sıfırlanmaz; checks'te ayrı grup yok → sahte RGS'te açık turla elle |
| 11 | RGS | Para birimleri doğru | çalışırken doğrulanacak | `money.js:12-25,55-73` (oyun9 ile bayt bayt aynı): USD/EUR/CAD/MXN/JPY(0)/USDT/BTC(6); `Intl` para stili yok; grup `tur`; uzun simgeler 400×225'te kişi gözü |
| 12 | RGS | Cent altı ödemeler doğru | çalışırken doğrulanacak | `money.js:65-69` sıfır olmayan kazanç 0 görünmez, `payout` BigInt (`:86-88`), sahne `oyun.js:91`; grup `tur` (cent altı alt testi) |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | çalışırken doğrulanacak | `kabuk.js:692` yalnız `r.active`; grup `tur` ("losing spin … no end-round") |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | çalışırken doğrulanacak | `kabuk.js:705-713` istekten önce; spin `:730`, boşluk `:975`, otomatik `:755`, alım/aç-kapa `:789,797`; fiyat = bahis × mod maliyeti; grup `hata` |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | hazır | `index.html:8-9` `overflow:hidden`, `#wrap position:fixed; inset:0` |
| 16 | Ön yüz | Boşluk tuşu = bet | çalışırken doğrulanacak | `kabuk.js:965-976`, dinleyici `window` (`:1012`), `preventDefault`, menüde etkisiz; grup `slam` |
| 17 | Ön yüz / kurallar | RTP | hazır | `oyun.js:123` + kitin "Modes" tablosu (`kabuk.js:142-158`): 6 modun hepsi 96.69%; tablolardan hesap 96,6900 (mysterylot 96,6901) = `math/report.json` |
| 18 | Ön yüz / kurallar | Maks. kazanç | hazır | `oyun.js:123` "5,000× the bet per round", Modes tablosunda her mod 5000×; tablolarda her modun en büyük ödemesi 5000× |
| 19 | Ön yüz / kurallar | Sembol ödemeleri | hazır | 10 sembol × 3/4/5/6, `E.T.pay`'den (`oyun.js:117`), bahse göre tutar (`arayuz.js:367-372`); küçük öneri: BONUS ve SEIZED için "pays nothing" yazılabilir (`oyun.js:128-129`) |
| 20 | Ön yüz / kurallar | Kazanç kombinasyonları | hazır | `oyun.js:121-122,127` = `engine.js:215-237` (ways, soldan bitişik, damga makara sayısına eklenir, bonusta × Overdue oranı) |
| 21 | Ön yüz / kurallar | Mod açıklamaları ve bedelleri | hazır | 6 modun hepsi menü + Modes tablosunda maliyetiyle (`engine.js:88` = `publish/index.json`: 1/2/75/100/300/260), "Features"'ta açıklama (`oyun.js:130-135`); gizli Repo King satılmaz, anlatılır |
| 22 | Ön yüz / kurallar | Bedava tur ve yeniden tetikleme koşulları | hazır | `oyun.js:128-132`: 3/4/5-6 BONUS → 10/12/10 spin, 2+ BONUS +3 (en çok 30), Repo King'de BONUS yok, 450× taban = `engine.js:77-86,259-303` |
| 23 | Ön yüz / kurallar | Genel uyarı | hazır | `metin.js:52` `rules.disc` (bütün maddeler + "TM and © 2026 Engine"), General bölümünde (`arayuz.js:384`) |
| 24 | Responsive | Desktop/Laptop | çalışırken doğrulanacak | tasarım `sahne-oyun.js:61` (1280×720 / 720×1280); grup `boyut` + 1024×576'da göz (bar üstünde nefes payı, Genie dersi) |
| 25 | Responsive | **Popout S/L** | **risk** | `game/ui/arayuz.js` + `arayuz.css` güncel kit 0.4.0'ın gerisinde: kitin panel ölçüm düzeltmesi (`studio-kit/kits/ui-core/arayuz.js:467,734` `ui-olc`, `arayuz.css:35`) oyunda yok (`game/ui/arayuz.js:466-467,724-728`); menü Rat Knotwork'ün issue aldığı 5 öğeli uzun açıklamalı biçim (`oyun.js:44-57`); `kurulum` grubu "byte copy of the current kit" şu an kırmızı (`tools/checks.js:94`); `popout` grubu 800×450'yi ölçmüyor (`tools/checks.js:427`). **Düzeltme:** `node tools/kit-kur.js buns` → `checks.js kurulum popout boyut` → 800×450 elle |
| 26 | Responsive | Mobile | çalışırken doğrulanacak | dikey tasarım `sahne-oyun.js:61`; grup `boyut` + gerçek telefon 425×812 dokunma |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | hazır | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | çalışırken doğrulanacak | finalnotice 75×, townight 100×, impound 300×, mysterylot 260× → `sor()` onay kartı, fiyat + sonraki bakiye (`kabuk.js:786-802`, `arayuz.js:310-312`); aç-kapada bar spin başına fiyatı gösterir (`arayuz.js:586-591`); grup `alim` |
| 29 | Oyun içi | Autoplay onay ister | çalışırken doğrulanacak | `kabuk.js:943-945` panel → sayı → "Start autoplay"; grup `otomatik` |
| 30 | Oyun içi | Kullanım kılavuzu var | hazır | kitin "Controls" bölümü (`arayuz.js:383`, `metin.js:44-51`) bütün bar düğmeleri; oyuna özel düğme yok |
| 31 | Oyun içi | Ses kapatılabilir | çalışırken doğrulanacak | bütün sesler `Ses` motorundan (`oyun.js:94,110,144-147`, `sahne-oyun.js:919-936`), doğrudan `Audio` yok; kulakla bonus, Repo King müziği ve büyük kazançta. Ses paketi ara paket (önceki BunsGame oyunlarından, `assets/ses/manifest.json` 26 Kas) |
| 32 | Oyun içi | İngilizce | çalışırken doğrulanacak | bütün oyun metinleri İngilizce, 67 metinde `undefined/NaN/{…}` yok (scratchpad `ho-social.js`); grup `kurallar` |
| 33 | Oyun içi | Geçersiz dil parametresi ekranı bozmaz | hazır | `launch.js:32,36` ve `metin.js:237-241` → `en`, eksik anahtar İngilizceye düşer |
| 34 | Oyun içi | Her modda 5 kazanç kurallarla tutarlı | çalışırken doğrulanacak | 6 modda 384 tablo satırı motorla yeniden üretildi, 0 fark (scratchpad `ho-replay.js`); sahne kazancı kitaptan (`sahne-oyun.js:434-450`), bar RGS tutarı (`kabuk.js:632-635`); gruplar `tur bonus notice mystery repo alim maks` + Studio'da her modda 5 kazançlı tur |
| 35 | Oyun içi | Mystery olasılıkları doğru | hazır | "60% / 32% / 8%" (`oyun.js:56,134`) = `lookUpTable_mysterylot_0.csv` katman payları %59,99999 / %31,99999 / %8,00000; Late Notice "about 14 times" = 13,8 |
| 36 | Stake.US | Çeviri uyumu (yasak kelime yok) | çalışırken doğrulanacak | kitin listesiyle 67 oyun metni → 0, kit sözlüğü 186 anahtar → 0 (`ho-social.js`); her metnin elle yazılmış social ikizi (`oyun.js:35,116`); resimlerdeki yazılar (`assets/art/giris/ad_*.webp`, `sym/wild.webp`, `sym/bonus.webp`, logo) kişi gözü; grup `social` (`Kabuk.sosyalTara()`) |
| 37 | Stake.US | SC/GC'de "$" öneki yok | çalışırken doğrulanacak | `money.js:22` GC/SC tutardan sonra; sahne rakamları simgesiz (`oyun.js:91`); oyun kodunda sabit `$` yok; grup `social` (`currency=XGC`) |
| 38 | Stake.US | Mod adları social terimlerine uyar | hazır | Base game, Late Notice, Final Notice, Tow Night, Impound, Mystery Lot, Repo King; kimlikler ve "1 SPIN" etiketi temiz (`engine.js:96-104`, `oyun.js:42-58`) |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | hazır | `metin.js:154-155` social: Base Play / Feature Multiplier / Total Play Worth / Final Multiplier, "Nothing will be played."; mod adları temiz |
| 40 | Stake.US | Social modda yalnız İngilizce | hazır | `metin.js:236-237` social → `en` |
| 41 | Replay | Replay URL'leri yüklenir ve istenen olayı oynatır | çalışırken doğrulanacak | `client.js:136-150` yalnız `GET /bet/replay/…`, cüzdan yok; `kabuk.js:1036-1047` kart + Start Replay, `:828-836` oynatma, Play Again `:836`; altı satırlı kart, tutarlar yuvarlanmadan (`arayuz.js:320-323`); grup `replay` |
| 42 | Replay | Bütün modlarda çalışır | çalışırken doğrulanacak | mod adı `launch.mode`'dan (`kabuk.js:824-826`), maliyet çarpanı yanıttan (`:1041`); 6 modun olay türlerinin hepsine sahne işleyicisi var (`sahne-oyun.js:320-450`); grup `replay` + Studio'da 6 modun her birinden bir replay |

## Belgede adı olmayan muhtemel maddeler (AI review isteminden; Studio listesiyle eşleşmesi doğrulanmadı)
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler (currency, lang, amount) | çalışırken doğrulanacak | `launch.js:53` geçersiz amount → 1.00 (`kabuk.js:1039`), currency yoksa USD/XGC (`kabuk.js:312`); grup `replay` |
| [173] Replay yeniden izlenebilir | çalışırken doğrulanacak | `kabuk.js:836` `replayKart(true)` → "Play Again" (`arayuz.js:327`); grup `replay` |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | hazır | altı satır baştan (`arayuz.js:320-323`) |
| [243] Replay 400×225'te çalışır | risk | Popout ile aynı kit farkı (madde 25); `replay=true&social=true&currency=XSC` 400×225 elle |
| [235]/[25] RTP ve maks. mod başına | hazır | madde 17-18 |
| 20 mod sınırı | hazır | 6 mod (`publish/index.json`) |
| Yalnız statik dosya / dış istek yok | hazır | `index.html:27-40`, fontlar yerel (`skin.css`), sahne yalnız yerel JSON (`sahne-oyun.js:73-76,91`) |
| Konsol hatası yok | çalışırken doğrulanacak | her grupta `hataYok()` (`tools/checks.js`) |

## Aşama B sonu (4 Aralık 2026, ajan)
- **#25 Popout S/L: hazır.** Kit kopyası güncel (core 0.4.0 + buns 3.3.0); `tools/checks.js popout` 400×225 / 640×360 / 800×450'de menü, onay,
  ayarlar, kurallar 12/12 yeşil. Tam koşu `qa/checks/checks.json`: 127 kontrol, 0 hata. UI ölçümü `qa/ui-olcum/buns/ozet.txt`: 820 kontrol, 0 hata.
- [243] replay 400×225: kit farkı kapandı; kart davranışı `checks.js replay` yeşil, 400×225'te gözle bakılmadı (çalışırken doğrulanacak).
- Güncel sayım: **18 hazır · 24 çalışırken doğrulanacak · 0 risk.**
