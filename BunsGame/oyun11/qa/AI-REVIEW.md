# Rat Knotwork — Engine AI review öz denetimi (orkestra/burst/ai-review/prompt.md, 2 Aralık 2026)

**Oyun:** Rat Knotwork (BunsGame, oyun 11), `BunsGame/oyun11`, ön yüz sürümü 0.1.0 (`game/oyun.js:14`), ui-core 0.3.0 + buns görünüm 3.2.2 (`game/ui/SURUM.json`).
**Kaynaklar:** `orkestra/burst/ai-review/prompt.md` (studio.engine.io/docs-content/prompt.md'nin yerel kopyası); kod: `game/index.html`, `game/oyun.js`,
`game/sahne-oyun.js`, `game/ui/{kabuk,arayuz,metin}.js`, `game/rgs/{launch,client,money}.js`, `game/ses/ses.js`, `game/engine.js`; matematik:
`publish/index.json`, `publish/lookUpTable_*.csv`, `math/report.json`, `math/DURUM.md`, `math/OLAYLAR.md`; test kanıtı: `qa/checks/checks-kismi.json`
(02.12 04:53, gruplar kurulum · ses · acilis · tur · beklenti · bonus: **48 kontrol, 0 hata**), `qa/dev/checks-1.log`, `qa/ses/ozet.json`.
**Yöntem:** oyun bu denetimde **çalıştırılmadı** (tarayıcı/sunucu yok). Kod okundu, test kanıtı okundu. Oturum dışında iki salt-okur betik koşuldu
(`scratchpad/rk-math.js`: yayın tablolarından RTP, maks. kazanç, Mystery katman payları ve Big Squeak başlangıç faresi payları; `scratchpad/rk-social.js`:
kitin kendi `findRestricted` listesiyle oyunun bütün metinleri ve social sözlüğü).
**Kit kanıtı:** `game/rgs/*.js`, `game/ui/{kabuk,arayuz,metin}.js`, `game/ui/arayuz.css`, `game/ses/ses.js` **Knife Assistant'takilerle bayt bayt aynı**
(SHA-256 karşılaştırıldı). Knife Assistant'ın 1 Aralık öz denetimi (`AsteraBurst/KnifeAssistant/qa/AI-REVIEW.md`) bu kodu gerçek tarayıcıda
çalıştırdı: geçersiz `rgs_url`, sıfır bakiye, boşluk tuşu, `lang=zz`, bütün para birimleri, 400×225 replay. Aynı buns kitiyle `BunsGame/oyun10`
(`qa/checks/checks-kismi.json`): replay altı satır + cüzdan çağrısı 0, social tarama temiz, XGC'de `$` yok. Görünüm (buns) Knife Assistant'tan farklı:
yerleşim maddeleri bu yüzden kişiye bırakıldı.

> Not: istem "51 madde" diyor ama içindeki numaralı liste **41 kılavuz** içeriyor (51'lik tam liste Studio'da). Aşağıda 41'in hepsi + "Also worth checking"
> maddeleri + 20 mod sınırı var.

## Özet
**35 PASS · 0 FAIL · 0 AT RISK · 6 NEEDS A HUMAN · 0 N/A** (41 numaralı kılavuz). Ek maddeler: 20 mod sınırı PASS, yalnız statik dosya PASS,
kazançlar kurallarla aynı PASS, konsol hatası PASS. Oyun bu denetimde çalıştırılmadı; yalnız kod + mevcut test kanıtı.

## Önce başarısızlar
FAIL yok, AT RISK yok. Yayın öncesi kalan iş: aşağıdaki 6 NEEDS A HUMAN maddesi ve `tools/checks.js`'in henüz koşulmamış grupları (bkz. "Düzeltilmesi gerekenler").

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `rgs/client.js:111-116` `/wallet/authenticate` `{ sessionID }` ile; adres yalnız `rgs_url`'den: `rgs/launch.js:17-28` (şemasız host'a `https://` eklenir, yol/sorgu reddedilir), `launch.js:57`. `game/` içinde başka host yok (yalnız `launch.js:15,22,24` ve font lisans metinleri). `checks acilis`: "balance and bet come from the RGS" `$1,000.00`/`$1.00` |
| 274 | Invalid rgs_url | PASS | `example.com` → `https://example.com/wallet/authenticate` başarısız → `kabuk.js:960` `olumcul()` → "Connection problem" + "Cannot reach the game server. Check your connection and reload the game." + Reload (`metin.js:64,77`, `kabuk.js:359-368`), kilitli bar; yedek host yok. Aynı kodla Knife Assistant `invalidRgs` çalıştırıldı |
| 183 | Bet sends play | PASS | `kabuk.js:567-573` → `client.js:118-123` `{ sessionID, amount, mode }`; `checks tur`: kayıp spinde 1 `/wallet/play`, kazançta tur sahnede oynadı, bakiye RGS'ten |
| 275 | No Stake Engine loader | PASS | `game/` içinde "stake engine / powered by stake / engineLoader" aramasında yalnız iki kod yorumu (`engine.js:2`, `ui/metin.js:184`); yükleyici BunsGame'in kendi açılışı (`skin.acilis`, `kabuk.js:917-923`), replay aynı yolu kullanır |
| 213 | Title | PASS | "Rat Knotwork" (`index.html:6` `<title>`, `oyun.js:14`, logo `assets/art/logo.webp`); yasak terim yok (Megaways, Gates of, Bonanza, Rush, Olympus… yok) |
| 217 | Offensive content | NEEDS A HUMAN | Tema: kanalizasyon, "Rat King" (kuyrukları düğümlü fareler), sembol olarak yüzük, kumbara, peynir, çuval. Kan/şiddet/çocuk kodda yok; resimlere bakılmadı (aşağıdaki listeye bkz.) |
| 253 | Distinct from existing titles | NEEDS A HUMAN | 7×6 küme + tumble + her tumble'da artan çarpan merdiveni (×1…×1000) yaygın bir mekanik; ad/tema "Rat King" başka bir slota benziyor mu bakılmalı |
| 242 | Bet parameters from authenticate | PASS | `client.js:67-87` (minBet/maxBet/stepBet/defaultBetLevel/betLevels zorunlu, varsayılan merdivende değilse ret), `money.js:102-114` (yalnız `betLevels`, yoksa min–max içinde stepBet ızgarası), `kabuk.js:962-965` varsayılan = `defaultBetLevel`; serbest giriş yok (seçici yalnız `S.levels`, `kabuk.js:838-839`), uçlarda +/− kapanır (`kabuk.js:340`). Mod başına `maxBet`: `kabuk.js:603-604` |
| 187 | Active round restores bet | PASS | `kabuk.js:969-973`: `round.active` ise bahis `round.amount` olur (merdivende yoksa eklenir), `kabuk.js:990-994` tur sonuna kadar oynatılır, `betIdx` sonra sıfırlanmaz; end-round `kabuk.js:589-597` |
| 219 | Currencies | PASS | `money.js:12-25,55-73`: USD `$10.00`, EUR `€10.00`, CAD `CA$10.00`, MXN `MX$10.00`, JPY `¥10` (0 ondalık), USDT `10.00 USDT`, BTC `10.000000 BTC` (6), XSC `10.00 SC`, XGC `10.00 GC`; `Intl` para stili yok, bilinmeyen kod "1.00 KOD". Para birimi authenticate `balance.currency`'den (`kabuk.js:962`). Aynı `money.js` ile Knife Assistant `para` çıktısı. Uzun sembollerin buns barında kesilmesi bu oyunda ölçülmedi → kişi listesi 3 |
| 273 | Sub-cent payouts | PASS | `checks tur`: "sub-cent win shown with every decimal the RGS pays ($0.055)"; `money.js:65-69` 0'a yuvarlamaz ($0.0015 kalır); sahne etiketleri de aynı biçimden (`oyun.js:69`) |
| 221 | Zero-win no end-round | PASS | `kabuk.js:589` yalnız `r.active` iken end-round; `checks tur`: kayıp spin `[1 play, 0 end-round]`, kazanç spini 1 end-round |
| 222 | Insufficient balance | PASS | `kabuk.js:602-610` `karsilar()` istekten önce: spin `:627`, boşluk (spin üzerinden `:872`), otomatik `:652`, alım/aç-kapa `:686,694`; fiyat = bahis × mod maliyeti (`M.cost`); mesaj "Balance too low for this bet." / social "…for this play." (`metin.js:64,158`). Önizleme dışında bakiye doldurma yok (`refill` yalnız preview istemcisinde). Knife Assistant `zeroBalance`: 0 `/wallet/play` |
| 228 | Space bar | PASS | `kabuk.js:862-873`, dinleyici `window` (`kabuk.js:909`), `preventDefault`, menü/pencere açıkken iş yapmaz, spin sırasında slam, an açıkken devam; tuş bırakılınca odaklı düğmeye basılmaz (`:875`) |
| 227 | No scroll | PASS | `index.html:8-9` `html, body { margin:0; height:100%; overflow:hidden }`, `#wrap { position:fixed; inset:0; overflow:hidden }`; yalnız kurallar penceresinin gövdesi içten kayar (`arayuz.js:290`) |
| 104 | Autoplay confirmation | PASS | `kabuk.js:840` AUTO yalnız panel açar (seçili sayı 0), `:841-842` sayı seçilip "Start autoplay" ile başlar |
| 31 | High-cost modes | PASS | `cost > 2`: squeak 100×, race 100×, court 300×, mystery 300× (`publish/index.json`). Hepsi onay kartından geçer: `kabuk.js:683-699` (`sor` → `ui.open('confirm')` → `onayla`), kartta fiyat ("Price" / aç-kapada "Price per spin") ve sonraki bakiye (`arayuz.js:231-246`). Aç-kapa modlarda (Big Squeak, Mystery Grate, Gutter Run) bar bahis alanı spin başına gerçek fiyatı gösterir (`arayuz.js:446-451`), tek dokunuşla kapanır (`arayuz.js:474-477`) |
| 107 | Sound off | PASS | Bütün sesler tek motordan: sahne `Sahne.sfx` → `Ses.cal`, kabuk `Kabuk.ses.bagla` → `Ses.cal` (`oyun.js:112-127`), müzik `Ses.muzik`, gerilim döngüsü `Ses.dongu` (`sahne-oyun.js:644,660`); hepsi `master` kazancından geçer (`ses/ses.js:287,303`), ses düğmesi `Ses.sessiz` → master 0 (`oyun.js:84`, `ses.js:728`). Doğrudan `Audio`/`AudioContext` yok (kitin yedek yolu `kabuk.js:218` da `sessiz`'e bakar) |
| 25 | RTP and max win | PASS | Kurallar "Modes" tablosu her mod için RTP + maks. kazanç (`kabuk.js:131-148`, `arayuz.js:307-314`): 6 modun hepsi **96.69% / 5,000×** (`oyun.js:16,41-46`, `report.json`). Yayın tablolarından hesap (`rk-math.js`): base, ante, squeak, race, court, mystery hepsi RTP **%96,6900**, maks. **5000×** → birebir |
| 24 | Every payout shown | PASS | "Paytable": 9 ödeyen sembolün hepsi, 7 boy sütunu (5, 6, 7, 8-9, 10-12, 13-16, 17+), oyuncunun bahsine göre tutar (`oyun.js:22,90`, `arayuz.js:299-304`); değerler doğrudan `E.T.pay`'den (motorla aynı). WILD ve BONUS'un ödemediği, düğüm çarpanı "How to win"'de |
| 26 | Win combinations | PASS | `oyun.js:91-96`: 7×6, 5+ yatay/dikey komşu küme, bütün kümeler aynı anda, tumble, düğüm merdiveni (1→×1 … 17+→×1000) adım başına o anki düğümle, tabanda spin sonunda sıfırlanır, bedava spinde kalmaz; `engine.js:211-246` ile aynı. Maks. kazançta tur biter |
| 27 | Every mode described with cost | PASS | `index.json`'daki 6 modun hepsi "Modes" tablosunda maliyetiyle (base 1×, Gutter Run 2×, Big Squeak 100×, Rat Race 100×, Sewer Court 300×, Mystery Grate 300×; çarpan RGS `gameModes`'tan, yoksa motordan) ve "Features"'ta açıklamasıyla (`oyun.js:99-106`). Gizli King of the Drains satılmaz, tabloda yok, kurallarda anlatılır |
| 29 | Free games explained | PASS | `oyun.js:99-102`: 3/4/5+ BONUS → Rat Race / Sewer Court / King of the Drains; 8 / 10 / 6 bedava spin; bedava spinde 3+ BONUS +3 (King +2), en çok 30 spin (`engine.js:263-266` ile aynı); başlangıç düğümleri, Sewer Court'ta her spinden önce +1 fare, King'te +2 ve 300× taban |
| 235 | Every control explained | PASS | Kitin "Controls" bölümü (`arayuz.js:293,315`, metinler `metin.js:44-51`): spin/stop, bahis −/+ ve tutara dokunma, autoplay, turbo, features (aç-kapayı kapatma dahil), skip, menu, sound = barın bütün düğmeleri (`arayuz.js:174-193`). Ayarlar penceresi kendi etiketli satırları. Oyuna özel düğme yok; Kral'a dokunmak yalnız süs tepkisi (`sahne-oyun.js:264-270`), sahneye dokunmak spin'i durdurur (spin satırında "stops … at once") |
| 185 | Disclaimer | PASS | `metin.js:52` `rules.disc`: Engine metninin bütün maddeleri birebir ("Malfunction voids… TM and © 2026 Engine."), "General" bölümünde her dilde ve social'da (`kabuk.js:147`, `arayuz.js:316`) |
| 266 | Chances accurate | PASS | Mystery Grate "68.4 / 26.8 / 4.8 %" (`oyun.js:46,104`, `T.mystery`) = yayın tablosu katman payları **%68,4000 / %26,8000 / %4,8000**. Big Squeak "×30 (26%), ×45 (26%), ×65 (18%), ×100 (12%), ×150 (8%), ×250 (5%), ×500 (3%), ×1000 (2%)" (`oyun.js:29,103`): tablodan her kimlik motorla yeniden oynatıldı → %25,99 / 25,98 / 17,97 / 11,79 / 8,08 / 5,09 / 3,07 / 2,03: tam yüzdeye yuvarlayınca hepsi birebir (bkz. öneri 1). "Rat Race about 14 times as often" = 1/1.401 ÷ 1/99,7 = 14,0 |
| 193 | Laptop 1024×576 | NEEDS A HUMAN | Yalnız 1280×720 ölçüldü (`checks acilis`: kompozisyon serbest alan içinde, ızgara yüksekliğin %81,8'i, tahta bara girmiyor). `boyut` grubu bu oyunda koşulmadı |
| 195 | Popout S/L | NEEDS A HUMAN | 400×225 / 800×450 bu oyunda ölçülmedi (buns görünümü; Knife Assistant'ın ölçümü başka görünümdü) |
| 194 | Mobile 425×812 | NEEDS A HUMAN | Dikey düzen kodda var (`sahne-oyun.js:257-261` `durum.port`), `qa/dev/e-port.png` çekilmiş; `dikey` grubu koşulmadı, dokunarak tur denenmedi |
| 223 | Double-tap zoom | PASS | `index.html:5` `width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | Bütün oyun metinleri İngilizce (`rk-social.js` dökümü: kurallar, modlar, bonuslar, paneller); eksik anahtar ham anahtar göstermez (`metin.js:242`); `checks acilis` uyarı 0, sayfa hatası 0 |
| 240 | Invalid language | PASS | `launch.js:32,36` bilinmeyen kod → `en`; `metin.js:236-242` her eksik anahtar İngilizceye düşer. Aynı kodla Knife Assistant `langZz` |
| 77 | Social wording | PASS | Kitin listesiyle (`metin.js:189-208`) tarama: oyunun 63 metni (mod adları/kimlikleri/cümleleri, bonuslar, paneller, kurallar, sembol adları) → **0**; social sözlüğün 183 anahtarı → **0**. Barda BET→PLAY, BUY BONUS→GET BONUS, Paytable→"Symbol wins" (`metin.js:149-155`). Resimlerdeki yazılar okunmadı (kişi listesi 5) |
| 78 | SC/GC, no $ | PASS | `money.js:22` XGC `GC`, XSC `SC`, sonra 2 ondalık; sahne rakamları para işaretini atar (`oyun.js:69`); oyun kodunda sabit `$` yok. Aynı kitle oyun10 `sosyalTara` XGC: `dolar: []` |
| 225 | Mode names social | PASS | Base game, Gutter Run, Big Squeak, Rat Race, Sewer Court, Mystery Grate, King of the Drains; kimlikler `base, ante, squeak, race, court, mystery` (`publish/index.json`) → yasak kelime yok, her yerde aynı ad (`engine.js:84-92`, `oyun.js:41-47`) |
| 188 | Replay no restricted words | PASS | Replay kartı social'da "Base Play / Feature Multiplier / Total Play Worth / Final Multiplier", not "…Nothing will be played." (`metin.js:153-154`); mod adı oyunun adı (temiz) |
| 171 | Replay loads and plays | PASS | `launch.js:46-55` replay; `client.js:136-150` yalnız `GET /bet/replay/{game}/{version}/{mode}/{event}`, cüzdan yöntemi ve oturum yok; `kabuk.js:933-946` önce kart + "Start Replay", `:725-734` kitaptaki tur sahnede; `S.faz='replay'` iken spin/bahis/özellik kapalı (`kabuk.js:624,334`); hata → "Connection problem" kartı (`:937`). Aynı kitle oyun10 `replay`: 6 satır, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount` (geçersizse yok sayılır → 1.00, `launch.js:53`, `kabuk.js:936`), `currency` (`kabuk.js:300`), `lang` (`launch.js:36`); bahis kartta hep görünür |
| 173 | Watch again | PASS | Bitince kart "Play Again" ile yeniden açılır (`kabuk.js:733`, `arayuz.js:259`) |
| 174 | Cost and multiplier | PASS | Altı satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost (= amount × costMultiplier), Payout Multiplier, Total Win; tutarlar yuvarlanmadan (`arayuz.js:249-260`) |
| 243 | Replay at 400×225 | NEEDS A HUMAN | Kod aynı; buns görünümünde 400×225 replay kartı bu oyunda çekilmedi |
| 20 mod | Mod sınırı | PASS | 6 mod (`publish/index.json`) |
| Ek | Yalnız statik dosya | PASS | `index.html` yalnız yerel dosya yükler; fontlar `ui/gorunum/fonts/`, PixiJS `sahne/lib/` |
| Ek | Kazançlar kurallarla aynı | PASS | `checks tur`: kazanç 155 = kitap, bar `$1.55`; `checks bonus`: bonus toplamı 1200 = kitap, bakiye = RGS; `verify.js` "All checks passed." (`checks kurulum`) |
| Ek | Konsol hataları | PASS | Koşulan 6 grubun her birinde "no page error: 0 errors" |

## Kişinin bakacakları
1. **[193] 1024×576:** açılış, bir spin, bir kazanç, özellik menüsü ve onay kartı; bar düğmeleri üst üste binmiyor, Kral ve künye bar altında kalmıyor.
2. **[195] 400×225 ve 800×450:** özellik menüsünde 5 kartın (Gutter Run, Big Squeak, Rat Race, Sewer Court, Mystery Grate) fiyatı ve düğmesi okunuyor
   mu (büyük tutarla da: XGC, yüksek bahis × 300); onay, autoplay, bahis seçici ve kurallar penceresi kesilmeden sığıyor mu.
3. **[219] uzun semboller:** CAD/MXN/USDT/BTC ile bakiye, bahis ve kazanç alanında yazı kesilmiyor (özellikle `1,234.567800 BTC`), 400×225'te de.
4. **[194] gerçek telefon 425×812, `device=mobile`:** dokunarak spin, menü, onay, bonus kartı; dikey düzende Kral ve düğüm künyesi görünüyor.
5. **[217] resimler:** semboller, Kral kuklası, 6 bonus amblemi ve 5 arka plan; rahatsız edici fare/kanalizasyon ayrıntısı yok. Resimlerde yazı varsa
   (BONUS/WILD sembolü, amblemler, logo) social yasak kelimesi taşımıyor.
6. **[253]** Stake'te "Rat King" adlı/temalı ya da "küme + tumble başına artan çarpan" sunan çok benzer bir oyun var mı (ad, logo, ana karakter).
7. **[243]** `replay=true` + `social=true&currency=XSC` ile 400×225'te kart, Start Replay, Play Again.
8. **[107]** sesi kapatıp bonus ve büyük kazançta kulakla dinle (kodda bütün yollar tek master'dan geçiyor).

## Düzeltilmesi gerekenler
**Zorunlu düzeltme yok** (FAIL 0, AT RISK 0). Onaya göndermeden önce:

- **Kalan testler:** `tools/checks.js`'in bu oyunda henüz sonuç vermeyen grupları koşulmalı: `altsent sayim skip slam turbo otomatik alim squeak mystery
  ante replay social sosyal buyuk kademe kurallar dokun betmod kart maks boyut dikey maskot hata`. Özellikle `alim` ([31] onay kartında `$100.00`, 0 play),
  `replay` ([171]), `social` + `sosyal` ([77]/[78]), `kurallar`, `boyut`/`dikey` ([193]/[194]/[195]) ve `hata`. Bu denetimdeki PASS'lerin çoğu kod + aynı kitle
  başka oyunlarda alınmış sonuçlara dayanıyor.

Küçük öneriler (hakem büyük olasılıkla takılmaz, ucuz):
1. **[266] Big Squeak payları:** `oyun.js:29` payları motorun çekiliş ağırlığından (`T.squeak.w`) yazıyor; yayın tablosu eğme yüzünden biraz farklı
   (%11,79 / 8,08 / 5,09 / 3,07 / 2,03). Tam yüzdeye yuvarlanınca aynı; bir ondalıkla 4 değer 0,1–0,2 puan farklı. İstenirse `math/run.js` Big Squeak
   başlangıç faresi paylarını tablodan `report.json`'a yazsın, `oyun.js` Mystery'deki gibi oradan okusun (ya da açıkça tam sayıya yuvarlasın).
2. **[24]/[26] BONUS satırı:** `oyun.js:99` BONUS'un kendisinin ödemediğini söylemiyor; "…and pays nothing itself." eklenebilir.
3. **Kit metni (oyunda değiştirilmez):** `metin.js:44` "During a spin it stops the reels at once": bu oyunda makara yok (ızgara). Kitte genel bir ifade
   ("stops the spin at once") düşünülebilir; şefe not.
4. **Oyuncuya görünmeyen eski notlar:** `engine.js:17-19` başlık yorumu eski kuralı yazıyor (Rat Race 10 spin / 1 fareden); `math/DURUM.md` "Doğrulanmadı"
   bölümü sahnenin bağlı olmadığını söylüyor (artık bağlı). Kurallar ekranı doğru (T bloğundan); yalnız belge düzeltmesi.
