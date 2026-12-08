# Krampus Hamper — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Krampus Hamper (AsteraWorks, AW35), `asteraworks/KrampusHamper`, ön yüz 1.0.0, ui-core 0.4.0 + aw 3.3.0.
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` "Studio teknik kontrol listesi (52 madde, Rat Knotwork'ten okundu)".
Belge 52 maddenin adını değil, grup başlıklarıyla 35 satır veriyor; alt maddeler ayrılınca 42 satır. Aşağıda belgede yazanlar; sonda AI review
isteminden (`orkestra/burst/ai-review/prompt.md`) muhtemel eksikler.
**Yöntem:** oyun çalıştırıldı (başsız Edge, kitin sahte RGS'i, sessiz). Kanıt: `qa/checks/checks.json` (`node tools/checks.js`, tam koşu),
`qa/ui-olcum/aw/ozet.txt` (10 boyut), `qa/ai/ai.json` (`node tools/ai-denetim.js`), ayrıntı `qa/AI-REVIEW.md`.
**Durum:** *hazır* = koşu ya da dosya kanıtlıyor · *kişi* = koşu geçti ama bir kişinin gözü/kulağı da gerekli · *risk* = açık sorun.

## Özet
**42 madde: 36 hazır · 6 kişi · 0 risk.** Belgede olmayan 8 muhtemel maddenin 8'i hazır.

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | hazır | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (`game/rgs/launch.js:15-19`, şemasız host'a https eklenir) |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | hazır | `ai invalidRgs`: "CONNECTION PROBLEM … RELOAD"; yedek host yok; `checks hata` |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | hazır | `checks tur`: bir `/wallet/play` `{ sessionID, amount, mode }`, tahta kitabın tahtası |
| 4 | PreChecks | Stake Engine Loader içermez | hazır | ifade yalnız iki kod yorumunda (`game/engine.js:2`, `game/ui/metin.js:185`); açılış AsteraWorks kitinin |
| 5 | Uyum | Benzersiz ad, yasak terim yok | hazır | "Krampus Hamper" (`game/index.html:6`, logo); Gates of / Bonanza / Megaways / Rush / RTP yok |
| 6 | Uyum | Uygunsuz içerik yok | kişi | çizgi film Krampus (boynuz, dil, huş demeti, zincir), kan yok; kişi gözü: dil ve sırıtış (`qa/SEF-TABAKA.jpg`) |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | Krampus temalı slotlar var; ad "Hamper", sepet tahtası, kapak etiketi çarpanı ve kömür toplama mekaniği ayrıştırır |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | kişi | `store/`: 3:4 ve 16:9 ayrı parlak arka plan + şeffaf ön plan, yazısız; editörde kurulmadı |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri kullanılır | hazır | kit: `betLevels`, `defaultBetLevel`, uçlarda +/− kapalı (`checks bet`, `checks para` BTC seviyeleri) |
| 10 | RGS | Açık tur bahis tutarını geri yükler | hazır | kit `kabuk-test devam`; oyun açık turu aynı kitapla oynatır (`checks replay`/`devam` kit grubu) |
| 11 | RGS | Para birimleri doğru | hazır | `ai para`: USD/EUR/CAD/MXN/JPY(0)/USDT/BTC(6); `checks para` |
| 12 | RGS | Cent altı ödemeler doğru | hazır | `checks tur`/`sayim`: kazanç tam ondalık, bakiye/bahis 2 ondalık kesik (ui-core 0.2.6+ kuralı) |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | hazır | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | hazır | `ai zeroBalance`: boşluk ve SPIN → 0 `/wallet/play`; alımlarda "BALANCE TOO LOW" (`checks hata`) |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | hazır | `checks boyut` + ai 1024×576 / 800×450 / 425×812: kaydırma yok |
| 16 | Ön yüz | Boşluk tuşu = bet | hazır | `ai space`: boşluk 1 tur oynattı, sayfa kaymadı; `checks slam` |
| 17 | Ön yüz / kurallar | RTP | hazır | kurallar mod tablosu 6 satır, her biri 96.22% (`ai kurallarRtp`) = `math/report.json` |
| 18 | Ön yüz / kurallar | Maks. kazanç | hazır | her mod 25,000× (kurallar + mod tablosu); `math/report.json` her modda ulaşılabilir |
| 19 | Ön yüz / kurallar | Sembol ödemeleri | hazır | 10 sembol × küme boyları bahse göre tutar (`game/oyun.js:32`, `checks kurallar`); BONUS, kömür ve sepet "pays nothing alone" |
| 20 | Ön yüz / kurallar | Kazanç kombinasyonları | hazır | "5 or more … touching horizontally or vertically", tumble, The Hamper toplama kuralı (`game/oyun.js:39-46`) = `engine.js` |
| 21 | Ön yüz / kurallar | Mod açıklamaları ve bedelleri | hazır | Naughty List 3×, One Lash 100×, Krampusnacht 100×, Black Sleigh 300×, Mystery Hamper 300× = `publish/index.json`; gizli The Long Night satılmaz, anlatılır |
| 22 | Ön yüz / kurallar | Bedava tur ve yeniden tetikleme koşulları | hazır | 3/4/5 çan → Krampusnacht / Black Sleigh / The Long Night; bonusta 3+ çan ek spin; The Long Night en az 300× (overtime) |
| 23 | Ön yüz / kurallar | Genel uyarı | hazır | `game/ui/metin.js:52` `rules.disc`, General bölümünde (`ai disclaimer`) |
| 24 | Responsive | Desktop/Laptop | hazır | ui-olcum 1280×720, 1920×1080, 1024×576 0 hata; tahta + çerçeve 16:9'da ekran yüksekliğinin %79,3'ü, bara girmez |
| 25 | Responsive | Popout S/L | hazır | kit 0.4.0 güncel kopya (`checks kurulum`); ui-olcum 400×225, 480×270, 800×450 0 hata; kabuk-test `popout` (400×225, 640×360) |
| 26 | Responsive | Mobile | kişi | ui-olcum 305–390 px genişlikler 0 hata, ai 425×812 tur; gerçek telefonda dokunarak denenmedi |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | hazır | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | hazır | One Lash, Krampusnacht, Black Sleigh, Mystery Hamper ve Naughty List açılışı fiyatlı onay kartı; onaydan önce 0 play (`checks alim`, `ante`, `lash`, `mystery`) |
| 29 | Oyun içi | Autoplay onay ister | hazır | panel → sayı → "Start autoplay" (`checks otomatik`) |
| 30 | Oyun içi | Kullanım kılavuzu var | hazır | kitin Controls bölümü bütün bar düğmeleri |
| 31 | Oyun içi | Ses kapatılabilir | kişi | bütün sesler tek motordan (`Ses`; `checks acilis`), ses düğmesi hepsini keser; kulakla denenmedi |
| 32 | Oyun içi | İngilizce | hazır | `checks kurallar`/`acilis`: anahtar/undefined/NaN yok |
| 33 | Oyun içi | Geçersiz dil parametresi ekranı bozmaz | hazır | `ai langZz` → İngilizce bar |
| 34 | Oyun içi | Her modda 5 kazanç kurallarla tutarlı | kişi | sahne kazancı kitaptan, bar RGS tutarı (`checks tur bonus mystery lash gizli maks`); Studio'da her modda 5 kazançlı tur oynanmadı |
| 35 | Oyun içi | Mystery olasılıkları doğru | hazır | kural "no bonus 25% · Krampusnacht 33% · Black Sleigh 34% · The Long Night 8%" = yayın katman payları (`math/report.json` mystery) |
| 36 | Stake.US | Çeviri uyumu (yasak kelime yok) | hazır | `Kabuk.sosyalTara()` temiz (`checks social`), her kural metninin social ikizi (`game/oyun.js:36` `w()`) |
| 37 | Stake.US | SC/GC'de "$" öneki yok | hazır | `ai para` XSC/XGC; `checks social` "$" 0 |
| 38 | Stake.US | Mod adları social terimlerine uyar | hazır | Base game, Naughty List, One Lash, Krampusnacht, Black Sleigh, Mystery Hamper, The Long Night; "1 SPIN" etiketi temiz |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | hazır | social: Base Play / Feature Multiplier / Total Play Worth / Final Multiplier (`ai replay400`) |
| 40 | Stake.US | Social modda yalnız İngilizce | hazır | kit: social → `en` |
| 41 | Replay | Replay URL'leri yüklenir ve istenen olayı oynatır | hazır | `checks replay`: kart önce, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 42 | Replay | Bütün modlarda çalışır | hazır | mod adı `launch.mode`'dan, maliyet çarpanı yanıttan; 6 modun bütün olay türlerinin sahne işleyicisi var (`game/sahne-oyun.js` `OLAY`) |

## Belgede adı olmayan muhtemel maddeler (AI review isteminden)
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | hazır | `ai replay400`: amount, `currency=XSC`, `social=true` kartta |
| [173] Replay yeniden izlenebilir | hazır | tur bitince kart yeniden "Start Replay" |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | hazır | altı satır baştan, tutarlar yuvarlanmaz |
| [243] Replay 400×225'te çalışır | hazır | `ai replay400`: oynadı, kaydırma yok |
| [235]/[25] RTP ve maks. mod başına | hazır | madde 17-18 |
| 20 mod sınırı | hazır | 6 mod (`publish/index.json`) |
| Yalnız statik dosya / dış istek yok | hazır | `game/index.html` yalnız yerel dosyalar; paket kapısı denetler |
| Konsol hatası yok | hazır | `checks` her grupta `hataYok()`, `temizlik: no page error` |
