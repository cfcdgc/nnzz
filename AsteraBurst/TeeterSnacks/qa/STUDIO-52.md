# Teeter Snacks — Studio teknik kontrol listesi (52 madde) öz denetimi, 4 Aralık 2026

**Oyun:** Teeter Snacks (AsteraBurst, AB39), `asteraworks/AsteraBurst/TeeterSnacks`, ön yüz 1.0.0, ui-core 0.4.0 + burst-ab 2.0.0 (hap).
**Liste kaynağı:** `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` "Studio teknik kontrol listesi (52 madde)". Belge 52 maddenin
35 satırını veriyor; alt maddeler ayrılınca 42 satır (Banshee Keening / Ogre Tenderizer ile aynı not).
**Yöntem:** kod ve matematik dosyaları okundu **ve oyun çalıştırıldı**: `node tools/checks.js` tam koşu (`qa/checks/checks.json`),
`tools/ui-olcum.js` (gerçek oyunda hap ölçümü, 13 boyut × 8 durum), `tools/ai-denetim.js --gpu` (`qa/ai/ai.json`), ses çakışması
(`qa/ses/cakisma.json`). Kanıt ayrıntısı `qa/AI-REVIEW.md`.
**Durum:** *doğrulandı* = kod + çalışan test kanıtlıyor · *kişi* = insan gözü/Studio gerekir · *risk* = bilinen açık.

## Özet
42 satırın 38'i doğrulandı, 4'ü kişi (uygunsuz içerik, benzerlik, kapak, gerçek telefon). Bilinen hata yok.

## Tablo
| # | Grup | Madde | Durum | Kanıt |
|---|---|---|---|---|
| 1 | PreChecks | RGS ile kimlik doğrulama | doğrulandı | kit `rgs/client.js`, `ui/kabuk.js`; host yalnız `rgs_url`'den; checks `acilis` |
| 2 | PreChecks | Geçersiz `rgs_url`'de doğru hata | doğrulandı | checks `rgs #274` (kitin hata kartı, oyun başlamaz) |
| 3 | PreChecks | Bet düğmesi play isteği gönderir | doğrulandı | `{ sessionID, amount, mode }`; checks `tur` (tek `/wallet/play`) |
| 4 | PreChecks | Stake Engine Loader içermez | doğrulandı | yükleyici AsteraBurst açılışı (kit); `ai.json loader:false` |
| 5 | Uyum | Benzersiz ad, yasak terim yok | doğrulandı | "Teeter Snacks" (`game/index.html:6`); Gates of / Bonanza / Megaways / Rush / & yok |
| 6 | Uyum | Uygunsuz içerik yok | kişi | tezgâhtar kız otomata tekme/omuz atıyor; kan, şiddet, açık kıyafet yok. `qa/SEF-TABAKA.jpg` |
| 7 | Uyum | Mevcut oyunlardan yeterince farklı | kişi | gece benzin istasyonu otomatı, sallanan paket, tekme; Burst katalogunda kişi bakmalı |
| 8 | Uyum | Kapak Stake sanat kurallarına uyar | kişi | `art/store/`: 3:4 ve 16:9 ayrı katman, yazısız şeffaf ön plan (1224×1632), parlak arka plan; ızgara `qa/kapak/kapak-izgara.jpg` (anahtar açılmadı); editörde kurulmadı |
| 9 | RGS | Authenticate'teki bütün bahis parametreleri kullanılır | doğrulandı | checks `rgs #242` (kısa merdiven, varsayılan 1.5) |
| 10 | RGS | Açık tur bahis tutarını geri yükler | doğrulandı | checks `rgs #187` ($2.00 ile sürdü, bir kez kapandı) |
| 11 | RGS | Para birimleri doğru | doğrulandı | `ai.json para`: USD, EUR, CAD, JPY, USDT, BTC (6 ondalık), XSC, XGC |
| 12 | RGS | Cent altı ödemeler doğru | doğrulandı | checks `tur`: kazanç `$0.005` tam; bakiye/bahis 2 ondalık kesik |
| 13 | RGS | Sıfır kazançta end-round gönderilmez | doğrulandı | checks `tur` (kayıpta 0, kazançta 1 end-round) |
| 14 | RGS | Yetersiz bakiyede play gönderilmez | doğrulandı | checks `rgs #222`; checks `hata` (reddedilen play yeniden gönderilmez) |
| 15 | Ön yüz | Ana çerçeve kaydırılamaz | doğrulandı | checks `boyut` (6 boyut), `ai.json boyut` (1024×576, 425×812) |
| 16 | Ön yüz | Boşluk tuşu = bet | doğrulandı | checks `rgs #228` |
| 17 | Ön yüz / kurallar | RTP | doğrulandı | RTP `math/report.json`'dan; 13 modun hepsi %96,40 (checks `kurallar`, `ai.json rtpSatir 15`) |
| 18 | Ön yüz / kurallar | Maks. kazanç | doğrulandı | "5,000× in every mode", yalnız doğal turla (NIGHT SHIFT kutusu); checks `maks` |
| 19 | Ön yüz / kurallar | Sembol (etiket) ödemeleri | doğrulandı | dört rafın etiketleri ve jeton başına sonuç olasılıkları; DUMP 3–6, GOLDEN TICKET ×; checks `kurallar` |
| 20 | Ön yüz / kurallar | Kazanç kombinasyonları | doğrulandı | "What a coin can do" (STUCK/DROP/KICK/DUMP/TICKET), tur = jetonların toplamı |
| 21 | Ön yüz / kurallar | Mod açıklamaları ve bedelleri | doğrulandı | 1/3/5 COINS = 1/3/5 × bet, Shake The Machine 60× = `engine.js` MODES = `publish/index.json` |
| 22 | Ön yüz / kurallar | Bedava tur ve yeniden tetikleme koşulları | doğrulandı (yok) | bedava tur yok; özel tur tek tur ve kurallarda anlatılıyor |
| 23 | Ön yüz / kurallar | Genel uyarı | doğrulandı | kit `rules.disc`, `ai.json disclaimer 7/7` |
| 24 | Responsive | Desktop/Laptop | doğrulandı | hap ölçümü 800×450–1920×1080; `ai.json` 1024×576 |
| 25 | Responsive | Popout S/L | doğrulandı | hap ölçümü 400×225, 480×270, 640×360 (bar, tur, kurallar, ayar, otomatik, bahis, onay, social) 0 hata |
| 26 | Responsive | Mobile | kişi | hap ölçümü 305–390 px 0 hata, dikey yerleşim; gerçek telefon denenmedi |
| 27 | Responsive | Çift dokunuşla yakınlaştırma kapalı | doğrulandı | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 28 | Oyun içi | Yüksek bedelli modlar onay ister | doğrulandı | Shake 60× onay kartıyla (checks `alim`, el ilanı yolu dahil); 3/5 COINS 1 jetondan ilk geçişte onay kartı (tur fiyatı), onaydan sonra 1'e dönene kadar sormaz (checks `secim` [31]) |
| 29 | Oyun içi | Autoplay onay ister | doğrulandı | checks `rgs #104`, `otomatik` |
| 30 | Oyun içi | Kullanım kılavuzu var | doğrulandı | kitin "Controls" + oyunun "Controls of this game" |
| 31 | Oyun içi | Ses kapatılabilir | doğrulandı | tek ses motoru (checks `acilis`), kitin ses düğmesi |
| 32 | Oyun içi | İngilizce | doğrulandı | oyun metinleri İngilizce; checks `kurallar`, `social` |
| 33 | Oyun içi | Geçersiz dil parametresi ekranı bozmaz | doğrulandı | checks `rgs #240` |
| 34 | Oyun içi | Her modda kazanç kurallarla tutarlı | doğrulandı | sahne toplamı = kitap = bar = RGS; checks `tur olaylar secim alim maks buyuk slam` (sayı kitap sırasıyla) |
| 35 | Oyun içi | Mystery olasılıkları doğru | doğrulandı (yok) | Mystery modu yok |
| 36 | Stake.US | Çeviri uyumu (yasak kelime yok) | doğrulandı | checks `social` (`Kabuk.sosyalTara` temiz; sosyal kurallarda buy/bet/cost/purchase yok) |
| 37 | Stake.US | SC/GC'de "$" öneki yok | doğrulandı | checks `social` (XGC), `ai.json para` XSC/XGC |
| 38 | Stake.US | Mod adları social terimlerine uyar | doğrulandı | Gold Row/Candy/Soda/Chips · n coins, Shake The Machine |
| 39 | Stake.US | Replay penceresinde yasak kelime yok | doğrulandı | `ai.json replay400` (social Shake replay, 400×225, yasak 0) |
| 40 | Stake.US | Social modda yalnız İngilizce | doğrulandı | kit social → `en` |
| 41 | Replay | Replay URL'leri yüklenir ve istenen olayı oynatır | doğrulandı | yalnız `GET /bet/replay/…`; altı satırlı kart; checks `replay` |
| 42 | Replay | Bütün modlarda çalışır | doğrulandı | sahnenin bütün olay türleri için işleyicisi var (checks `kurulum`); replay soda1 (checks) ve shake (`ai.json`) denendi |

## Belgede adı olmayan muhtemel maddeler (AI review isteminden)
| Madde | Durum | Kanıt |
|---|---|---|
| [172] Replay isteğe bağlı parametreler | doğrulandı | checks `replay`, `ai.json replay400` |
| [173] Replay yeniden izlenebilir | doğrulandı | "PLAY AGAIN" |
| [174] Replay'de bahis, maliyet çarpanı, gerçek maliyet | doğrulandı | altı satır baştan, tutarlar yuvarlanmadan |
| [243] Replay 400×225'te çalışır | doğrulandı | `ai.json replay400` |
| 20 mod sınırı | doğrulandı | 13 mod (`publish/index.json`) |
| Yalnız statik dosya / dış istek yok | doğrulandı | `index.html` dış adres yok (paket kapısı denetler) |
| Konsol hatası yok | doğrulandı | checks her grupta `hataYok()`; `ai.json errors: []` |
