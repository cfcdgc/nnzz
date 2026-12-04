# Tarantula Overture — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Tarantula Overture (AsteraWorks, AW44), `asteraworks/TarantulaOverture`, ön yüz 1.0.0, ui-core 0.4.0 + aw skin.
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
| 1 | PreChecks | RGS ile kimlik doğrulama | hazır | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (`game/rgs/launch.js:15-22`, şemasız host'a https eklenir) |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | hazır | `ai invalidRgs`: bağlantı hatası kartı + RELOAD, RGS çağrısı yok; `checks hata` |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | hazır | `checks tur`: bir `/wallet/play` `{ sessionID, amount, mode }`, tahta kitabın tahtası |
| 4 | PreChecks | Stake Engine Loader içermez | hazır | `ai loader: false`; ifade yalnız iki kod yorumunda (`game/engine.js:2`, `game/ui/metin.js:185`); açılış AsteraWorks kitinin |
| 5 | Uyum | Benzersiz ad, yasak terim yok | hazır | "Tarantula Overture" (`game/index.html:6`, logo); Gates of / Bonanza / Megaways / Rush / RTP yok |
| 6 | Uyum | Uygunsuz içerik yok | kişi | çizgi film örümcek kraliçe (opera divası, korse, dantel), kan yok, korku sahnesi yok; kişi gözü: örümcek bacakları (`qa/SEF-TABAKA.jpg`) |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | örümcek/opera temalı slotlar olabilir; ipek yol okuma (sütun 1'den bitişik yol), ağ düğümündeki çiy damlaları ve Three Acts ayrıştırır |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | kişi | `store/`: 3:4 ve 16:9 ayrı parlak arka plan + şeffaf ön plan (`fg-3x4.png`, `fg-16x9.png`), yazısız; editörde kurulmadı |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri kullanılır | hazır | kit: `betLevels`, `defaultBetLevel`, uçlarda +/− kapalı (`ai betLevels`, `checks para` BTC seviyeleri) |
| 10 | RGS | Açık tur bahis tutarını geri yükler | hazır | `ai activeRound` (açık tur kendi tutarıyla sürer); kit `kabuk-test devam` |
| 11 | RGS | Para birimleri doğru | hazır | `ai para`: USD/EUR/CAD/MXN/JPY(0)/USDT/BTC(6); `checks para` |
| 12 | RGS | Cent altı ödemeler doğru | hazır | `checks tur`/`para`: kazanç tam ondalık, bakiye/bahis 2 ondalık kesik (ui-core 0.2.6+ kuralı) |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | hazır | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | hazır | `ai zeroBalance`: boşluk ve SPIN → 0 `/wallet/play`; `checks hata` |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | hazır | `checks boyut` + ai 1024×576 / 800×450 / 425×812: kaydırma yok |
| 16 | Ön yüz | Boşluk tuşu = bet | hazır | `ai space`: boşluk 1 tur oynattı, sayfa kaymadı; `checks slam` |
| 17 | Ön yüz / kurallar | RTP | hazır | kurallar mod tablosu 8 satır, her biri 96.22% (`ai kurallar`) = `math/report.json` |
| 18 | Ön yüz / kurallar | Maks. kazanç | hazır | her mod 25,000× (kurallar + mod tablosu); `math/report.json` her modda doğal turla ulaşılabilir |
| 19 | Ön yüz / kurallar | Sembol ödemeleri | hazır | 10 sembol × ulaşılan sütun (4/5/6/7) tutarları bahse göre (`game/oyun.js:32`, `checks kurallar`); WILD ve COCOON açıklamalı |
| 20 | Ön yüz / kurallar | Kazanç kombinasyonları | hazır | ipek yol kuralı: 1. sütundaki her sembol aynı sembol ya da WILD taşıyan komşu (yukarı/aşağı/sol/sağ) hücrelerden yol örer; 4. sütuna ya da ötesine ulaşan yol ulaştığı en uzak sütuna göre öder, sembol başına tek yol; dört hücresinden en az 2'si yolda olan damla yola katılıp çarpar (`game/oyun.js:57-60`, örnek yol resmi) = `engine.js` |
| 21 | Ön yüz / kurallar | Mod açıklamaları ve bedelleri | hazır | Silk Thread 3×, One Bite 100×, Aria/Duet/Finale 100×, Black Opera 300×, Mystery Cocoon 300× = `publish/index.json`; gizli Opening Night satılmaz, anlatılır |
| 22 | Ön yüz / kurallar | Bedava tur ve yeniden tetikleme koşulları | hazır | 3/4/5 COCOON → Duet / Black Opera / Opening Night; bonusta 3+ COCOON ek spin; Opening Night en az 300× (ENCORE) |
| 23 | Ön yüz / kurallar | Genel uyarı | hazır | `game/ui/metin.js:52` `rules.disc` (`ai kurallar` disclaimer) |
| 24 | Responsive | Desktop/Laptop | hazır | ui-olcum 1280×720, 1920×1080, 1024×576 0 hata; tahta + çerçeve 16:9'da yüksekliğin %76,2'si, bara girmez (`checks yer`) |
| 25 | Responsive | Popout S/L | hazır | ui-olcum 400×225, 480×270, 800×450 0 hata; kit `kabuk-test popout` (400×225, 640×360) 112/112 (`qa/kabuk/`) |
| 26 | Responsive | Mobile | kişi | ui-olcum 305–390 px genişlikler 0 hata, ai 425×812 tur; gerçek telefonda dokunarak denenmedi |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | hazır | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | hazır | One Bite, Aria, Duet, Finale, Black Opera, Mystery Cocoon ve Silk Thread açılışı fiyatlı onay kartı; onaydan önce 0 play (`checks alim`, `ante`, `bite`, `mystery`) |
| 29 | Oyun içi | Autoplay onay ister | hazır | panel → sayı → "Start autoplay" (`checks otomatik`) |
| 30 | Oyun içi | Kullanım kılavuzu var | hazır | kitin Controls bölümü bütün bar düğmeleri |
| 31 | Oyun içi | Ses kapatılabilir | kişi | bütün sesler tek motordan (`Ses`; `checks acilis`), ses düğmesi hepsini keser; kulakla denenmedi |
| 32 | Oyun içi | İngilizce | hazır | `checks kurallar`/`acilis`: anahtar/undefined/NaN yok |
| 33 | Oyun içi | Geçersiz dil parametresi ekranı bozmaz | hazır | `ai langZz` → İngilizce bar |
| 34 | Oyun içi | Her modda 5 kazanç kurallarla tutarlı | kişi | sahne kazancı kitaptan, bar RGS tutarı (`checks tur bonus toplama gizli mystery bite maks`); Studio'da her modda 5 kazançlı tur oynanmadı |
| 35 | Oyun içi | Mystery olasılıkları doğru | hazır | kural "no bonus 25% · Duet 33% · Black Opera 34% · Opening Night 8%" = yayın katman payları (`math/report.json` mystery) |
| 36 | Stake.US | Çeviri uyumu (yasak kelime yok) | hazır | `Kabuk.sosyalTara()` temiz (`checks social`), her kural metninin social ikizi (`game/oyun.js:55` `w()`) |
| 37 | Stake.US | SC/GC'de "$" öneki yok | hazır | `ai para` XSC/XGC; `checks social` "$" 0 |
| 38 | Stake.US | Mod adları social terimlerine uyar | hazır | Base game, Silk Thread, One Bite, Aria, Duet, Finale, Black Opera, Mystery Cocoon, Opening Night; rozetler "1 SPIN", "10 SPINS" vb. temiz |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | hazır | social: Base Play / Feature Multiplier / Total Play Worth / Final Multiplier (`ai replay400`) |
| 40 | Stake.US | Social modda yalnız İngilizce | hazır | kit: social → `en` |
| 41 | Replay | Replay URL'leri yüklenir ve istenen olayı oynatır | hazır | `checks replay`: kart önce, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 42 | Replay | Bütün modlarda çalışır | hazır | mod adı `launch.mode`'dan, maliyet çarpanı yanıttan; 8 modun bütün olay türlerinin sahne işleyicisi var (`game/sahne-oyun.js` `OLAY`) |

## Belgede adı olmayan muhtemel maddeler (AI review isteminden)
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | hazır | `ai replay400`: amount, `currency=XSC`, `social=true` kartta |
| [173] Replay yeniden izlenebilir | hazır | tur bitince kart yeniden "Start Replay" |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | hazır | altı satır baştan, tutarlar yuvarlanmaz |
| [243] Replay 400×225'te çalışır | hazır | `ai replay400`: oynadı, kaydırma yok |
| [235]/[25] RTP ve maks. mod başına | hazır | madde 17-18 |
| 20 mod sınırı | hazır | 8 mod (`publish/index.json`) |
| Yalnız statik dosya / dış istek yok | hazır | `game/index.html` yalnız yerel dosyalar; paket kapısı denetler |
| Konsol hatası yok | hazır | `checks` her grupta `hataYok()`, `temizlik: no page error` |
