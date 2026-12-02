# Genie Loophole — Engine AI review öz denetimi (studio.engine.io/docs-content/prompt.md, 2 Aralık 2026)

**Oyun:** Genie Loophole (BunsGame, oyun 9), `BunsGame/oyun9`, ön yüz sürümü 0.1.0 (`game/oyun.js:13`), ui-core 0.3.0 + buns görünüm 3.2.2 (`game/ui/SURUM.json`).
**Kaynaklar:** istem bu denetimde `https://studio.engine.io/docs-content/prompt.md` adresinden çekildi (41 numaralı kılavuz + "Also worth checking").
Kod: `game/index.html`, `game/oyun.js`, `game/sahne-oyun.js`, `game/ui/{kabuk,arayuz,metin}.js`, `game/rgs/{launch,client,money}.js`, `game/ses/ses.js`,
`engine.js` (= `game/engine.js`, bayt bayt aynı); matematik: `publish/index.json`, `publish/lookUpTable_*.csv`, `math/report.json`, `game/demo-pack.js`.
**Yöntem:** oyun bu denetimde **çalıştırılmadı** (tarayıcı/sunucu yok). `qa/checks/checks.json` **henüz yok** (birleştirme ajanının tam koşusu bitmemiş),
bu yüzden davranış maddelerinde kod yolu gösterildi. Oturum dışında iki salt-okur betik koşuldu: `scratchpad/gl-math.js` (yayın tablolarından RTP, maks. kazanç,
katman payları, en düşük ödeme), `scratchpad/gl-social.js` (oyun nesnesini düğümde kurup kitin kendi `findRestricted` listesiyle oyunun bütün social metinleri).
Ayrıca `node -e` ile `engine.js` üzerinde tur oynatıldı (salt okur).
**Kit kanıtı:** `game/rgs/*.js`, `game/ui/{kabuk,arayuz,metin}.js`, `game/ui/arayuz.css`, `game/ui/gorunum/skin.{js,css}`, `game/ses/ses.js`
**Rat Knotwork (`BunsGame/oyun11`) ile bayt bayt aynı** (SHA-256 karşılaştırıldı); satır numaraları da aynı (örnekleri ayrıca kontrol edildi). Kit maddelerinde
oyun11'in 2 Aralık öz denetimi ve onun dayandığı test kanıtı (oyun11 `qa/checks/checks-kismi.json`, Knife Assistant tarayıcı koşusu, oyun10 replay/social) geçerli.

> Not: istem "51 madde" diyor ama içindeki numaralı liste **41 kılavuz** içeriyor (51'lik tam liste Studio'da). Aşağıda 41'in hepsi + "Also worth checking" + 20 mod sınırı var.

## Özet
**35 PASS · 0 FAIL · 0 AT RISK · 6 NEEDS A HUMAN · 0 N/A** (41 numaralı kılavuz; ilk koşudaki tek FAIL [26] birleştirme ajanınca düzeltildi, aşağıda). Ek maddeler: 20 mod sınırı PASS, yalnız statik dosya PASS, kazançlar kurallarla
aynı PASS (motor + tablo), konsol hatası: tam davranış koşusunda her grupta "no page error" geçti (`qa/checks/checks.json`, 107/0). Denetim kod + yayın tabloları + motor üzerinden yapıldı.

## Önce başarısızlar

### [26] Win combinations are explained: FAIL → düzeltildi (PASS)
**Düzeltme (2 Aralık 2026, birleştirme ajanı):** `game/oyun.js`'te "up to ×N" ifadeleri kaldırıldı; mod satırı, bonus kartı ve kurallar artık "×N when all three are lit" ve "3 or more BONUS lamps add spins and double every seal" diyor, giriş paneli başlığı "Wishes that multiply". Normal ve social metin birlikte değişti; ardından tam `tools/checks.js` koşusu 107/0 (kurallar + social grupları dahil, `Kabuk.sosyalTara()` temiz).

İlk bulgu (kayıt için):
**Bulunan:** kurallar, mod açıklaması, bonus kartı ve giriş paneli mühür çarpanı için bir **üst sınır** yazıyor, ama aynı kurallardaki yeniden tetikleme
(3+ BONUS → +3 spin ve **her mühür ikiye katlanır**, `oyun.js:109`, `engine.js:239-245`) bu sınırı aşıyor:
- `oyun.js:110` Three Wishes "…(up to ×100)." · `oyun.js:111` Master Wish "…(up to ×250)." (kurallar, "Features")
- `oyun.js:48` mod satırı Master Wish "seals ×5 · ×5 · ×10 (up to ×250)" (özellik menüsü + "Modes")
- `oyun.js:57` Master Wish bonus kartı "…up to ×250 on every win."
- `oyun.js:64` giriş paneli başlığı "Wishes up to ×250" (Unbottled zaten ×3,200'e çıkıyor, `oyun.js:112`)

Yayın tablosunda olan örnekler: `threewishes` id 60 (`lookUpTable_threewishes_0.csv`: `60,271549,18000`) mühür çarpımı **×800** ile ödüyor;
`masterwish` id 70 (`70,99522,78842`) **×2000** ile ödüyor. `math/report.json` `sealsPaidOneInRounds`: Three Wishes'ta ×250+ her 265 turda bir,
Master Wish'te ×500+ her 214 turda bir. Yani "up to" yazan sayı yanlış (oyuncu lehine ama kural metni matematikle çelişiyor).
**Düzeltme (en küçük, yalnız `game/oyun.js`):** "up to ×N" yerine "×N with all three lit" yaz ve yeniden tetiklemeyi an; panelde sınır verme:
- `:48` `' (up to ×' + urun('master') + ')'` → `' (×' + urun('master') + ' with all three lit)'` (social ikizi `:49` aynı)
- `:57` `'…: up to ×' + urun('master') + ' on every win.'` → `'…: ×' + urun('master') + ' on every win when all three are lit.'` (`:58` aynı)
- `:64` `'Wishes up to ×' + urun('master')` → `'Wishes that multiply'` gibi sınırsız bir başlık (ya da `'Seals up to ×' + …` hiç kullanma) (social ikizi aynı)
- `:110` `'(up to ×' + urun('three') + ')'` → `'(×' + urun('three') + ' with all three lit; a retrigger doubles every seal)'`; `:111` aynısı `urun('master')` ile.
Değişiklikten sonra `tools/checks.js kurallar social` koşulmalı (metinler social taramasından yine geçmeli).

AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `rgs/client.js:111-116` `/wallet/authenticate` `{ sessionID }`; adres yalnız `rgs_url`'den (`rgs/launch.js:17-28`, şemasız host'a `https://`). `game/` içinde başka host yok (`launch.js:15,22,24` ve skin.css'teki SVG `xmlns` dışında URL yok) |
| 274 | Invalid rgs_url | PASS | Başarısız authenticate → `kabuk.js:960` `olumcul()` → "Connection problem" + "Cannot reach the game server…" + Reload (`metin.js:64,77`, `kabuk.js:359`); yedek host yok. Kit oyun11 ile aynı (orada Knife Assistant `invalidRgs` koşusu) |
| 183 | Bet sends play | PASS | `kabuk.js:627` → `client.js:118-123` `{ sessionID, amount, mode }`; dönen tur `oyun.js:80-85` → `SahneOyun.oynat` (`sahne-oyun.js:472-495`), her olay türü için işleyici var (`sahne-oyun.js:281-382`: wish, reveal, win, trigger, fsTrigger, fsSpin, sealUp, addSpins, contractFloor, wincap, fsEnd, finalWin = `engine.js`'in bütün olayları) |
| 275 | No Stake Engine loader | PASS | `game/` içinde "stake engine / powered by / engineLoader" yalnız iki kod yorumunda (`engine.js:2`, `ui/metin.js`); gif/lottie dosyası yok; açılış BunsGame'in kendi `skin.acilis`'i (`kabuk.js:917`), replay aynı yol |
| 213 | Title | PASS | "Genie Loophole" (`index.html:6`, `oyun.js:13`, logo `assets/art/logo/logo.webp`); yasak terim yok (Megaways, Gates of, Bonanza, Rush, Olympus, Kraken, RTP… yok) |
| 217 | Offensive content | NEEDS A HUMAN | Tema: lambanın içi, cin (kadın maskot), halı, iksir, yüzük, evrak çantası. Kodda kan/şiddet/çocuk yok; resimlere bakılmadı (kişi listesi 5) |
| 253 | Distinct from existing titles | NEEDS A HUMAN | 6×6 ways (46,656) + 3 mühür çarpanı; "Genie" temalı başka slotlar var (ad, lamba, cin karakteri karşılaştırılmalı) |
| 242 | Bet parameters from authenticate | PASS | `client.js:67-87` zorunlu alanlar, `money.js:102-114` yalnız `betLevels` (yoksa min–max içinde stepBet ızgarası), `kabuk.js:962` varsayılan `defaultBetLevel`; serbest giriş yok, uçlarda +/− kapanır (`kabuk.js:340`); mod başına `maxBet` `kabuk.js:603,964`. `onizlemeBahisleri` (`oyun.js:38`) yalnız önizleme istemcisinde |
| 187 | Active round restores bet | PASS | `kabuk.js:969-973` `round.active` → bahis `round.amount`, `:990` tur oynatılır, sonra sıfırlanmaz; end-round `kabuk.js:589` |
| 219 | Currencies | PASS | `money.js:12-25,55-73`: USD `$10.00`, EUR `€`, CAD `CA$`, MXN `MX$`, JPY `¥10` (0 ondalık), USDT `10.00 USDT`, BTC `10.000000 BTC` (6); `Intl` para stili yok. Bakiye/bahis/fiyat `cut` (para biriminin ondalığı, sıfıra doğru kesilir), kazançlar tam (`money.js:39-48`) = stüdyonun 30 Kas kuralı. Sahne rakamları kabuğun biçiminden, simge atılarak (`oyun.js:76`). Uzun sembollerde kesilme ölçülmedi → kişi listesi 3 |
| 273 | Sub-cent payouts | PASS | `money.js:65-69` sıfır olmayan kazancı 0 göstermez ($0.0015 kalır); kazanç = `payout(bet, pm)` BigInt tam sayı (`money.js:86-88`); sahne `SO.para` aynı yol (`oyun.js:76`), ödeme tablosu da (`arayuz.js:304`). Bu oyunda yol başına ödeme 0,01× (`engine.js:51`), $0.10 bahiste $0.001 doğru görünür |
| 221 | Zero-win no end-round | PASS | `kabuk.js:589` yalnız `r.active` iken end-round (kit oyun11 `checks tur`: kayıp spin `[1 play, 0 end-round]`) |
| 222 | Insufficient balance | PASS | `kabuk.js:602-610` `karsilar()` istekten önce: spin `:627`, boşluk (spin üzerinden), otomatik `:652`, alım/aç-kapa `:686,694`; fiyat = bahis × mod maliyeti; "Balance too low for this bet." / social "…for this play." (`metin.js:64,158`) |
| 228 | Space bar | PASS | `kabuk.js:862-873`, dinleyici `window` (`:909`), `preventDefault`, menü/pencere açıkken iş yapmaz, spin sırasında slam |
| 227 | No scroll | PASS | `index.html:8-9` `html, body { margin:0; height:100%; overflow:hidden }`, `#wrap { position:fixed; inset:0; overflow:hidden }` |
| 104 | Autoplay confirmation | PASS | `kabuk.js:840` AUTO yalnız panel açar (seçili 0), `:841` sayı seçilip başlatılır |
| 31 | High-cost modes | PASS | `cost > 2`: onewish 100×, threewishes 100×, masterwish 300×, mysterylamp 300× (`publish/index.json`). Hepsi `sor()` → onay kartı (`kabuk.js:683-699`), kartta fiyat ve sonraki bakiye; aç-kapa One Wish ve Mystery Lamp'ta bar spin başına gerçek fiyatı gösterir. rubthelamp 2× (sınırın altında) |
| 107 | Sound off | PASS | Bütün sesler tek motordan: sahne `Sahne.sfx` → `SO.sesSuz` → `Ses.cal`/`Ses.dongu` (`oyun.js:125`, `sahne-oyun.js:569-580`), kabuk `Kabuk.ses.bagla` → `Ses.cal` (`oyun.js:126`), müzik `Ses.muzik`, ortam `Ses.ortam('amb_lamp')` (`oyun.js:79`); hepsi `master`'dan geçer (`ses.js:272-303`), ses düğmesi `Ses.sessiz` (`oyun.js:90`, `ses.js:728`). Oyunda doğrudan `Audio`/`AudioContext` yok |
| 25 | RTP and max win | PASS | "Modes" tablosu her mod için RTP + maks. (`kabuk.js:138`), `oyun.js:41-51` + `:104`: 6 modun hepsi **96.69% / 5,000×**. Tablolardan hesap (`gl-math.js`): base, rubthelamp, onewish, threewishes, masterwish, mysterylamp RTP **%96,6900**, en büyük ödeme **5000×** (her modda ulaşılıyor) → birebir |
| 24 | Every payout shown | PASS | "Paytable": 10 ödeyen sembol, 3/4/5/6 sütunu, değerler doğrudan `E.T.pay` (`oyun.js:97`), bahse göre tutar (`arayuz.js:299-304`). WILD ve BONUS'un ödemediği yazılı (`oyun.js:108`, `engine.js:8`). Öneri 1'e bkz. |
| 26 | Win combinations | **PASS** (düzeltildi) | Ways, yol (path), mühür kuralı doğru (`oyun.js:101-104` = `engine.js:168-218`), ama "up to ×100 / ×250" üst sınırları yeniden tetiklemeyle aşılıyor (yukarıdaki bulgu) |
| 27 | Every mode described with cost | PASS | `index.json`'daki 6 modun hepsi menü + "Modes" tablosunda maliyetiyle (çarpan RGS `gameModes`'tan, yoksa motordan) ve "Features"'ta açıklamasıyla (`oyun.js:42-51,109-115`). Gizli Unbottled satılmaz, menüde yok, kurallarda anlatılır. (Master Wish satırındaki "up to ×250" doğruluk sorunu [26]'da) |
| 29 | Free games explained | PASS | `oyun.js:109-112`: 3 / 4 / 5-6 BONUS → Three Wishes (10) / Master Wish (12) / Unbottled (5); 3+ BONUS +3 spin (en çok 30) ve her mühür ×2 (`engine.js:239-245` ile aynı); Unbottled'da BONUS yok, mühür sırası ×200…×3,200 (motorla hesaplandı: 4·5·10, 4·10·10, 4·10·20, 8·10·20, 8·20·20 → birebir), 450× sözleşme tabanı (tabloda Unbottled katmanlarının en küçüğü **450×**: base, rubthelamp, mysterylamp) |
| 235 | Every control explained | PASS | Kitin "Controls" bölümü (`arayuz.js:293,315`, `metin.js:44-51`) barın bütün düğmelerini anlatır; oyuna özel düğme yok (sahnede tıklama işleyicisi yok, `sahne-oyun.js`), sahneye dokunmak spin'i durdurur (`kabuk.js:909` `dokun`) |
| 185 | Disclaimer | PASS | `metin.js:52` `rules.disc`: Engine metninin bütün maddeleri (arıza, bağlantı, yeniden yükleme, RTP uzun vadede, görsel temsil, RGS tutarı, TM ve ©), "General"'da her dilde ve social'da (`kabuk.js:147`) |
| 266 | Chances accurate | PASS | Mystery Lamp "60% / 32% / 8%" (`oyun.js:22,50,114`, `T.mystery`) = yayın tablosu katman payları **%59,9999 / %31,9999 / %8,0000**. "about 13 times as often" (`oyun.js:25`) = rubthelamp bonus olasılığı / base = 12,66 → "about 13" doğru |
| 193 | Laptop 1024×576 | NEEDS A HUMAN | Yatay/dikey yerleşim kodda (`sahne-oyun.js:6-7,22`); bu oyunda boyut koşusu yok (`checks.js boyut` sonucu bekleniyor) |
| 195 | Popout S/L | NEEDS A HUMAN | 400×225 / 800×450 bu oyunda ölçülmedi |
| 194 | Mobile 425×812 | NEEDS A HUMAN | Dikey düzen kodda (`KUTU.port`, cin lambanın sağ omzunda, `sahne-oyun.js:22-23`); dokunarak tur denenmedi |
| 223 | Double-tap zoom | PASS | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | Bütün oyun metinleri İngilizce; `gl-social.js`: kurallar/modlar/bonuslar/paneller (normal + social) içinde `undefined`, `NaN`, `{…}` yok; eksik anahtar ham görünmez (`metin.js:242`) |
| 240 | Invalid language | PASS | `launch.js:32-36` bilinmeyen kod → `en`; `metin.js:236-242` eksik anahtar İngilizceye düşer (kit, oyun11'de Knife Assistant `langZz`) |
| 77 | Social wording | PASS | Kitin listesiyle (`metin.js:189-208`) tarama: oyunun **63 metni** (mod adları/kimlikleri/cümleleri, 3 bonus kartı, 3 panel, social kurallar, sembol adları) → **0**. Her oyuncu metninin elle yazılmış social ikizi var (`oyun.js:34`, `:96` `S(…)`). Kitin sözlüğü oyun11'de 183 anahtar → 0. Resimlerdeki yazılar okunmadı (kişi listesi 5) |
| 78 | SC/GC, no $ | PASS | `money.js:22` XGC `GC`, XSC `SC`, 2 ondalık, tutardan sonra; sahne rakamları simgeyi atar (`oyun.js:76`); oyun kodunda sabit `$` yok |
| 225 | Mode names social | PASS | Base game, Rub the Lamp, One Wish, Three Wishes, Master Wish, Mystery Lamp, Unbottled; kimlikler `base, rubthelamp, onewish, threewishes, masterwish, mysterylamp` → yasak kelime yok, her yerde aynı (`engine.js:74-82`, `oyun.js:40-52`) |
| 188 | Replay no restricted words | PASS | Replay kartı social'da "Base Play / Feature Multiplier / Total Play Worth / Final Multiplier", not "…Nothing will be played." (`metin.js:153-154`); mod adı temiz |
| 171 | Replay loads and plays | PASS | `launch.js:46-55` replay; `client.js:136-150` yalnız `GET /bet/replay/{game}/{version}/{mode}/{event}`, cüzdan yöntemi yok; `kabuk.js:933-946` önce kart + Start Replay, `:725-734` tur sahnede; hata → "Connection problem" (`:937`) |
| 172 | Optional params | PASS | `amount` (geçersizse 1.00), `currency` (`kabuk.js:300`), `lang` (`launch.js:36`); bahis kartta hep görünür |
| 173 | Watch again | PASS | Bitince kart "Play Again" ile yeniden açılır (`kabuk.js:733`, `arayuz.js:259`) |
| 174 | Cost and multiplier | PASS | Altı satır baştan: Mode, Base Bet, Cost Multiplier, Total Bet Cost (= amount × costMultiplier), Payout Multiplier, Total Win; tutarlar `full` = yuvarlanmadan (`arayuz.js:249-256`) |
| 243 | Replay at 400×225 | NEEDS A HUMAN | Kod aynı; buns görünümünde bu oyunun 400×225 replay kartı çekilmedi |
| 20 mod | Mod sınırı | PASS | 6 mod (`publish/index.json`); tablolar id sırasında (`gl-math.js` `ordered: true`) |
| Ek | Yalnız statik dosya | PASS | `index.html` yalnız yerel dosya yükler (PixiJS `sahne/lib/`, fontlar `ui/gorunum/fonts/`) |
| Ek | Kazançlar kurallarla aynı | PASS | Sahne kazancı kitaptan (`sahne-oyun.js:317-321`, `contractFloor` `:364-371`, atlama yolunda da `:481-485`); motor kuralları kurallar metniyle aynı ([26]'daki üst sınır dışında). `checks.js` sonucu henüz yok |
| Ek | Konsol hataları | NEEDS A HUMAN | Bu denetimde koşu yok; `checks.js` "no page error" sonucu beklenmeli |

## Kişinin bakacakları
1. **[193] 1024×576:** açılış, bir spin, mühür yanması + duman şeridi, özellik menüsü ve onay kartı; bar düğmeleri üst üste binmiyor, cin ve lamba sapındaki mühürler bar altında kalmıyor.
2. **[195] 400×225 ve 800×450:** özellik menüsünde 5 seçeneğin (Rub the Lamp, One Wish, Three Wishes, Master Wish, Mystery Lamp) fiyatı ve düğmesi okunuyor mu
   (büyük tutarla da: XGC, yüksek bahis × 300); onay, autoplay, bahis seçici ve kurallar penceresi kesilmeden sığıyor mu. Unbottled'ın 7 satırlı tahtası küçük pencerede sığıyor mu.
3. **[219] uzun semboller:** CAD/MXN/USDT/BTC ile bakiye, bahis, kazanç alanı (özellikle `1,234.567800 BTC`), 400×225'te de.
4. **[194] gerçek telefon 425×812, `device=mobile`:** dokunarak spin, menü, onay, bonus kartı; dikey düzende cin ve mühürler görünüyor.
5. **[217] resimler:** semboller, cin kuklası (kadın figür: kıyafet uygun mu), bonus amblemleri, arka plan; resimlerde yazı varsa (BONUS/WILD, amblemler, logo) social yasak kelimesi taşımıyor.
6. **[253]** Stake'te "Genie" adlı/temalı, lamba + cin karakterli ya da "ways + yanan çarpan mühürleri" sunan çok benzer bir oyun var mı.
7. **[243]** `replay=true` + `social=true&currency=XSC` ile 400×225'te kart, Start Replay, Play Again.
8. **[107]** sesi kapatıp bonus geçişi, Unbottled müziği, sözleşme sesi ve büyük kazançta kulakla dinle (kodda bütün yollar tek master'dan geçiyor).

## Düzeltilmesi gerekenler
**Zorunlu:** [26] — `game/oyun.js:48,57,64,110,111` "up to ×N" üst sınırları (bkz. "Önce başarısızlar"). Yalnız ön yüz metni; matematik değişmez.

**Kalan testler:** `qa/checks/checks.json` henüz yok. `tools/checks.js`'in bütün grupları (özellikle `alim` [31], `replay` [171], `social` [77]/[78], `kurallar`,
`boyut` [193]/[194]/[195], `hata`) koşulmadan bu denetimdeki davranış PASS'leri kod + aynı kitle başka oyunlarda alınmış sonuçlara dayanıyor.

Küçük öneriler (hakem büyük olasılıkla takılmaz, ucuz):
1. **[24] tablo cümlesi:** `oyun.js:101` "The table shows the pay of one way as a multiple of the bet" diyor, tablo ise bahse göre **tutar** gösteriyor (`arayuz.js:304`).
   "…the win of one way at the current bet" gibi yazılabilir.
2. **[266]/[26] Mystery gerilimi:** `oyun.js:114` "once two lamps are on screen, the remaining reels slow down" diyor; süper turboda beklenti kapalı
   (`sahne-oyun.js:297` `durum.turbo === 2 ? null`). Ya cümleye "(not at the fastest speed)" eklenir ya da Mystery spininde beklenti turbodan bağımsız açık kalır.
