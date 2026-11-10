# Fizz Lab v0.8.0 — Studio onay listesi (51 madde), 10 Kasım 2026

Studio'daki "Guidelines 0/51" listesinin her maddesi. Testler headless Edge'de `tools/mock-rgs.js` ile yapıldı
(gerçek Studio RGS'i değil). **Geçti** = kanıtını gördüm. **Sende** = yalnızca senin ya da Stake'in yapabileceği iş.

## Ön kontroller

| Madde | Sonuç | Kanıt |
|---|---|---|
| Açılışta RGS ile kimlik doğrulama | Geçti | Açılışta tek `POST /wallet/authenticate`, bakiye $100.00 göründü |
| Geçersiz `rgs_url` düzgün hata verir | Geçti | "Connection problem · Cannot reach the game server" penceresi |
| Bet düğmesi başarılı play isteği yollar | Geçti | 4 spin → 4 `POST /wallet/play`, bakiye $100 → $96 |
| Stake Engine yükleyicisi yok | Geçti | Kendi AsteraWorks açılışı ve yükleyicisi |

## Uyum

| Madde | Sonuç | Kanıt |
|---|---|---|
| Oyun adı özgün, yasaklı terim yok | Geçti | "Fizz Lab": listede yok |
| Görsellerde uygunsuz içerik yok | Sende | Yetişkin bilim insanı, şeker semboller; çocuk figürü yok. Son karar hakemde |
| Var olan oyunlardan yeterince farklı | Sende | Hakem yargısı |

## Kutucuk

| Madde | Sonuç | Kanıt |
|---|---|---|
| Kutucuk Stake kurallarına uyar | Sende | Katmanlar hazır (`art/out`): parlak arka plan, yazısız ön plan. Kutucuğu Studio editöründe sen kurmalısın |

## RGS

| Madde | Sonuç | Kanıt |
|---|---|---|
| Bahis değerleri authenticate'ten gelir | Geçti | Seviyeler 0,10 / 0,25 / 3,00 verildi: varsayılan $0.25, üst $3.00, alt $0.10 |
| Yarım kalan tur bahsini geri yükler | Geçti (17 Ekim) | RGS kodu o günden beri değişmedi; bu turda yeniden denenmedi |
| Para birimleri doğru | Geçti | JPY ¥1,000 · EUR €1,000.00 · BTC 1,000.00 BTC · USD $ |
| Sent altı ödemeler doğru | Geçti | `npm test` "sub-cent amounts keep their precision" |
| Sıfır kazançta end-round gitmez | Geçti | 4 kayıp spin, hiç `end-round` isteği yok |
| Bakiye yetmezse play gitmez | Geçti | Bakiye 0: Space ve Spin → istek yok, "Balance too low for this bet." |

## Önyüz ve kurallar

| Madde | Sonuç | Kanıt |
|---|---|---|
| Space bet düğmesine bağlı | Geçti | Space ile 4 play isteği |
| Ana çerçeve kaymaz | Geçti | 1024×576, 800×450, 400×225, 425×812: taşma 0 |
| RTP ve max win kurallarda | Geçti | Kurallarda %96,15 altı kez (her mod), 25,000× |
| Sembol ödemeleri | Geçti | Ödeme tablosu motorun `PAYTABLE`'ından çizilir |
| Kazanç kombinasyonları | Geçti | 8–9 / 10–11 / 12+ küme boyları |
| Modların açıklaması ve fiyatı | Geçti | 5 modun adı ve fiyatı kurallarda |
| Free spin ve yeniden tetikleme | Geçti | "3 or more Bonus during free spins add 3 spins" |
| Genel feragat metni | Geçti | Kurallarda var |
| Pahalı modlar onay ister | Geçti (17 Ekim) | Onay penceresi kodu değişmedi; bu turda yeniden denenmedi |

## Duyarlı görünüm

| Madde | Sonuç | Kanıt |
|---|---|---|
| Masaüstü | Geçti | 1024×576 ve 1280×720: yükleme, spin, bonus girişi, MEGA WIN, toplam ekranı |
| Popout S/L | Geçti | 400×225 ve 800×450: spin ve replay, kırık görsel yok |
| Mobil | Geçti | 425×812 emülasyon. Gerçek telefonda denenmedi |
| Çift dokunma zoom kapalı | Geçti (17 Ekim) | `touch-action` kuralı değişmedi |

## Autoplay, ses, dil

| Madde | Sonuç | Kanıt |
|---|---|---|
| Autoplay onay adımı ister | Geçti | Düğme önce spin sayısı penceresini açar, oyun kendiliğinden başlamaz |
| Kullanım rehberi kurallarda | Geçti | Space, autoplay, hız düğmeleri anlatılıyor |
| Ses kapatılabilir | Geçti (17 Ekim) | Ses penceresinde Mute ve iki kaydırıcı; değişmedi |
| İngilizce | Geçti | Tüm metinler İngilizce |
| Geçersiz dil bozmaz | Geçti | `lang=zz` → İngilizce ("ENTER THE LAB") |
| Her modda 5 kazanç kurallara uyar | Geçti | Ödemeler tek kaynaktan (motor); `verify` 600.036 turu book ile karşılaştırdı |
| Mystery olasılıkları doğru | Geçti | Yayın tablosundan hesap: %40,00 / %20,00 / %32,00 / %8,00, kurallardaki ile aynı |

## Stake.US (social)

| Madde | Sonuç | Kanıt |
|---|---|---|
| Social çeviriler | Geçti | Oyun + kurallar açıkken tüm metin tarandı: yasaklı kelime 0 |
| SC ve GC, "$" yok | Geçti | "1,000.00 SC", "1.00 GC"; ekranda "$" yok |
| Mod adları social kurallarına uyar | Geçti | Adlarda buy / bet / pay yok |
| Replay penceresinde yasaklı kelime yok | Geçti | Social replay tarandı: 0 |
| Social modda yalnızca İngilizce | Geçti (17 Ekim) | Dil seçimi kodu değişmedi |

## Replay

| Madde | Sonuç | Kanıt |
|---|---|---|
| Replay açılır ve oynar | Geçti | Base, Lab, Super replay'leri oynandı; cüzdan isteği yok |
| currency, language, amount | Geçti | `currency=XGC&amount=1000000` uygulandı |
| Bitince yeniden oynatma | Geçti | Dört boyutta "PLAY AGAIN" görünür |
| Bahis ve çarpan gösterilir | Geçti | Panelde BET 1.00 · WIN 50.00 |
| Popout S'te replay | Geçti | 400×225'te panel ve düğme ekran içinde |

## Son onay listesi (Stake tarafı)

Bet seviyesi şablonu, Provably Fair ve Replay'in açılması, ön yüz ve matematik isteklerinin onayı, kanal duyurusu,
eski telefonlarda deneme ve yayın sonrası adımlar Stake ekibinin ve senin Studio'da yapacağın işler; oyun dosyalarıyla
ilgili değil. Matematik risk sınırlarını yerelde hesapladım, hepsi içinde (bkz. CLAUDE.md), ama şablonu Studio belirler.

## Denenmeyenler

Gerçek Studio RGS'i, gerçek telefon ve Safari/Firefox, Orb Storm ve Hidden Lab ekranları, seslerin kulakla kalitesi.
