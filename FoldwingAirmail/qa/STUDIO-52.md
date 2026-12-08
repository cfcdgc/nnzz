# Foldwing Airmail — Studio teknik kontrol listesi (52 madde) öz denetimi

Liste: `studio-kit/arastirma/ONAY-SONUCLARI-2026-12-03.md` "Studio teknik kontrol listesi" (Rat Knotwork'ten okunan 52 madde).
Kanıtlar: davranış testleri `qa/checks/checks.json` (`node tools/checks.js`, gerçek sahne, sahte RGS), ek denetim `qa/ai/ai.log`
(`node tools/ai.js`), arayüz ölçümü `qa/ui-olcum/burst-aw/ozet.txt` (`node tools/ui-olcum.js`, 13 boyut × 8 durum), ses çakışması
`qa/ses/cakisma.txt` (6 koşu, ihlal 0: `qa/ses/cakisma-ozet.json`), kurallar metni `qa/ai/kurallar.txt`. Hepsi yerel sahte RGS ve başsız Edge; gerçek Studio RGS'i denenmedi.

Durum: **TAMAM** = kendi testimizle görüldü · **KİŞİ** = bir insanın bakması gerekir · **YOK** = bu oyunda yok (gerekçeli).

## PreChecks
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 1 | RGS ile kimlik doğrulama | TAMAM | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` |
| 2 | Geçersiz `rgs_url`'de doğru hata | TAMAM | `rgs_url=example.invalid` → "CONNECTION PROBLEM … RELOAD" (`ai.log invalidRgs`) |
| 3 | Bet düğmesi play isteği gönderir | TAMAM | `checks tur`: bir `/wallet/play` `{sessionID, amount, mode}` |
| 4 | Stake Engine Loader yok | TAMAM | `game/` içinde ifade yalnız iki kod yorumunda (`engine.js:2`, `ui/metin.js:185`); yükleyici AsteraWorks açılışı |

## Uyum
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 5 | Benzersiz ad, yasak terim yok | TAMAM | "Foldwing Airmail": Gates of / Bonanza / Rush / Boosted / Megaways … yok |
| 6 | Uygunsuz içerik yok | KİŞİ | kuzgun posta müdürü, kâğıt uçak, güvercin; kan, şiddet, çocuk yok (`qa/kanit/maskot.jpg`) |
| 7 | Mevcut oyunlardan yeterince farklı | KİŞİ | kâğıt uçak + güvercinlik duvarı + katlama seçimi; Burst'te benzerini bilmiyoruz |
| 8 | Kapak sanat kurallarına uyar | TAMAM | parlak arka plan + saydam ön plan, görselde yazı yok (`store/KAPAK.md`) |

## RGS
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 9 | authenticate'teki bütün bahis parametreleri | TAMAM | kit: `betLevels`, `defaultBetLevel`; `checks tur` 0,01'lik yapılandırmayla |
| 10 | Açık tur bahis tutarını geri yükler | TAMAM | kit `kabuk` devam yolu (açık tur kendi `amount`'uyla); oyun aynı kitabı oynatır |
| 11 | Para birimleri ve cent altı ödemeler | TAMAM | 9 para birimi (`ai.log para`: USD $, EUR €, CAD CA$, MXN MX$, JPY ¥ 0 ondalık, USDT, BTC 6 ondalık, GC, SC); cent altı `$0.002` tam (`checks tur`) |
| 12 | Sıfır kazançta end-round yok | TAMAM | `checks tur`: kayıpta 0, kazançta 1 end-round |
| 13 | Yetersiz bakiyede play yok | TAMAM | bakiye 0: boşluk ve FLY → 0 play, "Balance too low for this bet." (`ai.log zeroBalance`) |

## Ön yüz
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 14 | Ana çerçeve kaydırılamaz | TAMAM | `checks boyut` + `ai.log boy*`: 1024×576, 800×450, 640×360, 425×812, 400×225, 390×844 kaydırma yok |
| 15 | Boşluk tuşu = bet | TAMAM | kit `tus()` (window keydown, preventDefault); `ai.log space` |
| 16–23 | Kurallar: RTP, maks. kazanç, değerler, kazanç yolu, modlar + bedelleri, özel tur, genel uyarı | TAMAM | `checks kurallar` + `qa/ai/kurallar.txt`: her modda 96.22% ve 10,000× (`math/report.json`), 3 duvar tablosu (değer × bahis), uçuşun üç sonu, LETTERS 1/3/5 = 1/3/5 × bahis, Express Post 90×, Air Mail, kozmetik uyarısı, "Malfunction voids…" |

## Responsive
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 24 | Desktop / Laptop | TAMAM + KİŞİ | 1280×720, 1920×1080, 1024×576 tur oynadı; ui-olcum |
| 25 | Popout S / L | TAMAM + KİŞİ | 400×225, 480×270, 640×360, 800×450: ui-olcum (onay kartı, kurallar, otomatik, bahis panelleri dahil), `qa/ai/boy-400x225.jpg`, `boy-800x450.jpg` |
| 26 | Mobile | TAMAM + KİŞİ | 305×560 … 390×844, 425×812; gerçek telefon denenmedi |
| 27 | Çift dokunuş yakınlaştırma kapalı | TAMAM | `index.html:5` `maximum-scale=1,user-scalable=no`; kit düğmeleri `touch-action: manipulation` |

## Oyun içi
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 28 | Yüksek bedelli mod onay ister | TAMAM | Express Post 90×: kit onay kartı fiyatıyla, onaydan önce 0 play (`checks express`); LETTERS 3/5 bedeli pilde yazılı (3×/5×, ≤ 5×) |
| 29 | Autoplay onay ister | TAMAM | kit `bar-auto` paneli (sayı seç + başlat); `checks otomatik` |
| 30 | Kullanım kılavuzu | TAMAM | kurallar "Controls" bölümü: FLY, LETTERS, katlama tepsisi, Express etiketi, bahis ±, otomatik, turbo, menü, ses, BEST |
| 31 | Ses kapatılabilir | TAMAM + KİŞİ | tek ses motoru (`Ses`; kabuk + sahne + müzik); kulakla denenmedi |
| 32 | İngilizce | TAMAM | bütün metin İngilizce, anahtar/undefined yok |
| 33 | Geçersiz dil ekranı bozmaz | TAMAM | `lang=zz` → İngilizce (`ai.log langZz`) |
| 34 | Her modda 5 kazanç kurallarla tutarlı | TAMAM | `checks olaylar/secim/express/hava/maks`: dart, glider, stunt3, glider5, stunt Air Mail, express, maks.; bar toplamı = kitap |
| 35 | Mystery olasılıkları | YOK | Mystery modu yok. Kurallardaki sınıf olasılıkları (`E.sinifP`) motorun ağırlıklarından yazılır |

## Stake.US (social)
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 36 | Çeviri uyumu | TAMAM | `checks social`: kabuk yasak kelime bulmadı (`Kabuk.sosyalTara`) |
| 37 | SC/GC'de "$" yok | TAMAM | XGC "1,237.51 GC", XSC "… SC" |
| 38 | Mod adları social terimlerine uyar | TAMAM | DART / GLIDER / STUNT, LETTERS, EXPRESS POST: yasak kelime yok |
| 39 | Replay penceresinde yasak kelime yok | TAMAM | 400×225 social replay kartı (`ai.log replay400`: yasak = false) |
| 40 | Social modda yalnız İngilizce | TAMAM | tek dil |

## Replay
| # | Madde | Durum | Kanıt |
|---|---|---|---|
| 41 | Replay URL'leri yüklenir, olayı oynatır | TAMAM | `checks replay`: stunt3 turu sahnede, cüzdan çağrısı yok |
| 42 | Bütün modlarda | TAMAM + KİŞİ | aynı kitap oynatıcısı; 10 modun hepsi aynı olay türleri (fly/letter/finalWin); Studio'da gerçek replay kimlikleriyle denenmedi |

Not: listedeki 52 maddenin bir kısmı (ör. 16–23 kurallar alt maddeleri) burada tek satırda toplandı; ayrıntı `qa/AI-REVIEW.md`'de madde madde.
