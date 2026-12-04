# Hyena Overdue — Engine AI review öz denetimi (orkestra/burst/ai-review/prompt.md, 4 Aralık 2026)

**Oyun:** Hyena Overdue (BunsGame, BG38), `BunsGame/oyun13`, ön yüz sürümü 1.0.0 (`game/oyun.js:13`), ui-core 0.4.0 + buns görünüm 3.3.0 (`game/ui/SURUM.json:4-6`).
**Kaynaklar:** istem `orkestra/burst/ai-review/prompt.md` (Part 3: 41 numaralı kılavuz + "Also worth checking" + 20 mod sınırı).
Kod: `game/index.html`, `game/oyun.js`, `game/sahne-oyun.js`, `game/ui/{kabuk,arayuz,metin}.js`, `game/rgs/{launch,client,money}.js`, `game/ses/ses.js`,
`engine.js` (= `game/engine.js`, SHA-256 `b7886577…` ikisinde de aynı ve `math/report.json` `engineSha256` ile aynı); matematik: `publish/index.json`,
`publish/lookUpTable_*.csv`, `math/report.json`, `game/demo-pack.js`.
**Yöntem:** yalnız kod okundu; tarayıcı, sunucu, `tools/*` **çalıştırılmadı**. `qa/checks/checks.json` **yok** (`qa/bak.log`: test sırası CDP yuvası bekliyor),
bu yüzden davranış maddelerinde kod yolu + "çalışırken doğrulanacak: `tools/checks.js` grubu X" yazıldı; kod kanıtlamıyorsa NEEDS A HUMAN.
Oturum dışında üç salt-okur betik (scratchpad, oyun klasörüne hiçbir şey yazmaz): `ho-math.js` (yayın tablolarından mod başına RTP, maks., en küçük ödeme),
`ho-tier.js` (kimlik katmanlarına göre pay: Mystery ve bonus katmanları), `ho-social.js` (oyun nesnesini `vm` içinde kurup kitin kendi
`Kabuk.oyunMetinleri` + `sosyalBul` + `Arayuz.metin.socialTexts` ile bütün social metinler), `ho-replay.js` (6 modun her birinde 64 tablo satırını
`engine.js` ile yeniden üretip `payoutMultiplier`ı tabloyla karşılaştırma, maks. kazanç satırları dahil).

**Kit kanıtı (SHA-256 karşılaştırıldı):**
- `game/rgs/{launch,client,money}.js` ve `game/ses/ses.js` **Genie Loophole (`oyun9`) ve Rat Knotwork (`oyun11`) ile bayt bayt aynı** → bu dosyalarda oyun9 `qa/AI-REVIEW.md` satır numaraları geçerli (örnekleri ayrıca okundu: `money.js:12-25, 55-73, 86-88, 102-114`, `client.js:111-150`, `launch.js:17-36`).
- `game/ui/{kabuk,metin}.js`, `gorunum/skin.js` **0.4.0**: oyun9/oyun11'deki 0.3.7 kopyalardan **farklı** (yalnız `oyun12` ile aynı, o oyunun denetimi yok) → kit maddeleri bu denetimde 0.4.0 kodundan yeniden okundu.
- `game/ui/arayuz.js` (`1e70dbe2…`) ve `arayuz.css` (`24df891f…`) **hiçbir oyunla ve güncel `studio-kit/kits/ui-core` ile aynı değil**: oyundaki kopya `SURUM.json` tarihli (4 Ara 09:27) 0.4.0 anlık görüntüsü; kit 11:15'te 0.4.0 içinde yeniden değişti (aşağıda [195]).

## Özet
**35 PASS · 0 FAIL · 1 AT RISK · 5 NEEDS A HUMAN · 0 N/A** (41 numaralı kılavuz; yalnız kod okundu, oyun çalıştırılmadı).
Ek maddeler: 20 mod sınırı PASS (6 mod), yalnız statik dosya PASS, kazançlar kurallarla aynı PASS (motor + tablo), konsol hataları NEEDS A HUMAN (`checks.js` her grupta `hataYok()`; sonuç yok).

## Önce başarısızlar

FAIL yok.

### [195] Popout S 400×225 / L 800×450: AT RISK
**Bulunan:**
- Oyundaki kit kopyası güncel kitin gerisinde. `game/ui/arayuz.js` ile `studio-kit/kits/ui-core/arayuz.js` farkı tam olarak panel sığdırma ölçümünde:
  kit `fitPanel` öncesi `p.classList.add('ui-olc')` (kit `arayuz.js:467, 734`: "measured without the cards' motion (an entering card is still 3u low)")
  ve `arayuz.css:35` `.ui .ui-olc … { transform: none !important; }` ekledi; oyunda bunlar yok (`game/ui/arayuz.js:466-467, 724-728`, `game/ui/arayuz.css:34`).
  Ayrıca fiyat satırının satır kutusu (`studio-kit/kits/ui-core/arayuz.css:549-552`, `arayuz.js:698-722`) değişti.
- Bu oyunun özellik menüsü Rat Knotwork'ün Popout issue'sunu alan biçimin aynısı: **5 öğe** (Late Notice, Final Notice, Tow Night, Impound, Mystery Lot; `oyun.js:44-57`),
  3×2 dizilim, uzun açıklamalar (Final Notice ve Mystery Lot cümleleri 120-150 karakter, `oyun.js:47, 56`).
- `tools/checks.js` `kurulum` grubu "game/ui is a byte copy of the current kit (else: node tools/kit-kur.js)" (`tools/checks.js:94`) şu an **kırmızı** verir
  (`SURUM.json` `arayuz.js 1e70dbe2…` ≠ kit `8e387466…`).
- `popout` grubu yalnız 400×225 ve 640×360 ölçüyor (`tools/checks.js:427`); Studio'nun Popout L'si 800×450 ölçülmüyor.
**Düzeltme:** `node tools/kit-kur.js buns` ile `game/ui`'yi güncel 0.4.0'a çek (oyun kodu değişmez), sonra `node tools/checks.js kurulum popout boyut`;
800×450'yi elle ya da `popout` listesine ekleyerek ölç. Kit gün içinde değişiyor (oyun14/15'te `arayuz.js` yine başka: `ea68bb9d…`); göndermeden hemen önce son kez kur.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `rgs/client.js:114-116` `/wallet/authenticate` `{ sessionID }`; adres yalnız `rgs_url`'den, şemasız host'a `https://` (`rgs/launch.js:17-28,57`). `game/` içinde başka host yok: `http(s)://` yalnız `launch.js:15,22,24` (şema ekleme) ve pixi kütüphanesi. Çağrı `kabuk.js:1063`. Çalışırken doğrulanacak: `checks.js` grubu `acilis` |
| 274 | Invalid rgs_url | PASS | authenticate hatası → `kabuk.js:1063` `olumcul()` → hata kartı "Connection problem" + Reload (`kabuk.js:387-396`, `metin.js:65`); bozuk parametre → `launch.js:58-60` `kind: 'invalid'` → `kabuk.js:1028` "This game link is not valid…" (`metin.js:85`). Yedek host yok. Çalışırken doğrulanacak: grup `hata` |
| 183 | Bet sends play | PASS | `kabuk.js:726-731` spin → `:674` `rgs.play(amount, mode)` → `client.js:118-123` `{ sessionID, amount, mode }`; tur `kabuk.js:685` → `oyun.js:95-100` → `SahneOyun.oynat` (`sahne-oyun.js:620-640`). Motorun bütün olay türlerine işleyici var (`sahne-oyun.js:320-450`: notice, reveal, win, trigger, fsTrigger, fsSpin, interest, stick, seize, seized, addSpins, topUp, wincap, fsEnd, finalWin; `ho-replay.js` 6 modda görülen olay türlerinin hepsi bu listede). Çalışırken doğrulanacak: grup `tur` |
| 275 | No Stake Engine loader | PASS | "stake engine / powered by / engineLoader" yalnız iki kod yorumunda (`engine.js:2`, `ui/metin.js:185`); gif/lottie yok; açılış kitin kendi giriş ekranı (`kabuk.js:1017`, `oyun.js:69-77`), replay aynı yoldan (`kabuk.js:1036-1047`) |
| 213 | Title | PASS | "Hyena Overdue" (`index.html:6`, `oyun.js:13`, logo `assets/art/logo/logo.webp`); Megaways/XWays/Enhanced/Boosted/RTP/Gates of/Bonanza/Olympus/Rush/Kraken/Waylanders yok. Logo resmindeki yazı okunmadı (kişi listesi 5) |
| 217 | Offensive content | NEEDS A HUMAN | Tema: sırıtan sırtlan haciz memuru, çekici, otopark, lüks eşyalar (küvet, gramofon, avize, plak, elmas tasma). Kodda kan/şiddet/çocuk yok; resimlere bakılmadı (kişi listesi 5) |
| 253 | Distinct from existing titles | NEEDS A HUMAN | 6×5 ways (15,625) + toplanan etiketle en ucuz sembolü tahtadan çekme ("SEIZED", `engine.js:14-27`) + Overdue çarpan merdiveni; haciz/çekici temalı başka slotla karşılaştırılmalı |
| 242 | Bet parameters from authenticate | PASS | `client.js:67-87` minBet/maxBet/stepBet/defaultBetLevel/betLevels zorunlu, `defaultBetLevel` merdivende değilse ret; `money.js:102-114` yalnız `betLevels`; `kabuk.js:1065` `S.levels = M.levels(a.config)`, `:1068` başlangıç `defaultBetLevel`; serbest giriş yok, seçici yalnız `S.levels` (`kabuk.js:941-942`), uçlarda +/− kapanır (`kabuk.js:368` `canBetUp/canBetDown`, `:766`); mod başına `maxBet` `kabuk.js:707,1067`. `onizlemeBahisleri` (`oyun.js:40`) yalnız önizleme istemcisinde (`kabuk.js:1059`). Çalışırken doğrulanacak: grup `kurulum` (bakiye/bahis RGS'ten, `checks.js:118`) |
| 187 | Active round restores bet | PASS | `kabuk.js:1072-1076` `round.active` → bahis `round.amount` (merdivende yoksa eklenir), `:1093-1097` tur sonuna kadar oynatılır, sonra bahis sıfırlanmaz (`bitir` `:679-703` bahse dokunmaz). Çalışırken doğrulanacak: gerçek oturumda ya da sahte RGS'te açık tur (checks'te ayrı grup yok → `tur`/`hata` sonrası elle) |
| 219 | Currencies | PASS | `money.js:12-25,55-73` (oyun9 ile aynı dosya): USD `$`, EUR `€`, CAD `CA$`, MXN `MX$`, JPY `¥` 0 ondalık, USDT `10.00 USDT`, BTC `10.000000 BTC` 6 ondalık; `Intl` para stili yok; birim `balance.currency`'den (`kabuk.js:1065`). Bakiye/bahis/fiyat `cut`, kazançlar tam (`money.js:38-48`). Sahne rakamları kabuğun biçiminden, simge atılarak (`oyun.js:91`); paytable `M.payout` ile (`arayuz.js:372`). Uzun simgelerde kesilme ölçülmedi (kişi listesi 3). Çalışırken doğrulanacak: grup `tur` (cent altı alt testi) |
| 273 | Sub-cent payouts | PASS | `money.js:65-69` sıfır olmayan kazancı 0 göstermez; `payout` BigInt tam sayı (`money.js:86-88`); sahne `SO.para` aynı yol, `{ win: true }` (`oyun.js:91`). En küçük yol ödemesi 0,20× (`engine.js:62`). Çalışırken doğrulanacak: grup `tur` ("sub-cent win shown with every decimal", `checks.js:175`) |
| 221 | Zero-win no end-round | PASS | `kabuk.js:692` end-round yalnız `r.active` iken; önizleme RGS'i de `active: win > 0` (`client.js:183`). Çalışırken doğrulanacak: grup `tur` ("losing spin: one play request, no end-round", `checks.js:158`) |
| 222 | Insufficient balance | PASS | `kabuk.js:705-713` `karsilar()` istekten **önce**: spin `:730` (boşluk tuşu da `spin()` üzerinden, `:975`), otomatik `:755`, alım/aç-kapa `:789,797`; fiyat = bahis × modun gerçek maliyeti (`M.cost(bet(), carpan(mode))`); mesaj "Balance too low for this bet." / social "…for this play." (`metin.js:65,159`); aç-kapa özellik bakiye yetmezse kendini kapatır (`kabuk.js:715`). Çalışırken doğrulanacak: grup `hata` (ERR_IPB) |
| 228 | Space bar | PASS | `kabuk.js:965-976`, dinleyici `root` = `window` (`:1012`), `preventDefault` (`:968`), odaklı düğmeyi bırakır (`:969,978`), pencere/menü açıkken iş yapmaz (`:970`), dönüşte slam (`:974`). Çalışırken doğrulanacak: grup `slam` |
| 227 | No scroll | PASS | `index.html:8-9` `html, body { margin:0; height:100%; overflow:hidden }`, `#wrap { position:fixed; inset:0; overflow:hidden }` |
| 104 | Autoplay confirmation | PASS | `kabuk.js:943` AUTO yalnız paneli açar (seçili 0), `:944` sayı seçilir, `:945` "Start autoplay" ile başlar (`n > 0` şart). Çalışırken doğrulanacak: grup `otomatik` |
| 31 | High-cost modes | PASS | `cost > 2`: finalnotice 75×, townight 100×, impound 300×, mysterylot 260× (`publish/index.json`). Hepsi `sor()` → onay kartı, kartta fiyat ("Price" / aç-kapada "Price per spin") ve sonraki bakiye (`kabuk.js:786-792`, `arayuz.js:310-312`); onaydan önce istek yok (`kabuk.js:793-802`). Aç-kapa (Final Notice, Mystery Lot) açıkken bar bahis alanında spin başına gerçek fiyatı gösterir (`arayuz.js:586-591`). latenotice 2× (sınırın altında, yine de onaylı). Çalışırken doğrulanacak: grup `alim` ("confirmation before anything is bought … 0 play", `checks.js:261`) |
| 107 | Sound off | PASS | Bütün sesler tek motordan: sahne `Sahne.sfx` → `SO.sesSuz` → `Ses.cal`/`Ses.dongu` (`oyun.js:145`, `sahne-oyun.js:47,919-936`), kabuk `Kabuk.ses.bagla` → `Ses.cal` (`oyun.js:146-147`), müzik `Ses.muzik` (`oyun.js:94`, `sahne-oyun.js:645`), ortam `Ses.ortam('amb_yard')` (`oyun.js:94`); ses düğmesi `kabuk.js:948` → `oyun.sesAyar` → `Ses.sessiz` (`oyun.js:110`); `ses.js` oyun9 ile aynı (tek `master`). Oyunda doğrudan `Audio`/`AudioContext` yok (yalnız `ses/ses.js:267`). Not: `assets/ses` ara paket, önceki BunsGame oyunlarından ödünç (`assets/ses/manifest.json` "built 2026-11-26"); sahnenin çağırdığı bütün ses adları pakette var. Çalışırken doğrulanacak: kulakla (kişi listesi 8) |
| 25 | RTP and max win | PASS | Kurallar "How to win" `oyun.js:123`: "Maximum win: 5,000× … RTP by mode: Base game 96.69% · Late Notice 96.69% · Final Notice 96.69% · Tow Night 96.69% · Impound 96.69% · Mystery Lot 96.69%"; kitin "Modes" tablosu her mod için ad, maliyet, RTP, maks. (`kabuk.js:142-158`, `oyun.js:43-57` `rtp`, `maks`). Değerler `demo-pack.js` raporundan (`oyun.js:14-16`), elle yazılmamış. Tablolardan hesap (`ho-math.js`): base 96,6900 · latenotice 96,6900 · finalnotice 96,6900 · townight 96,6900 · impound 96,6900 · mysterylot 96,6901 (%); en büyük ödeme her modda **5000×** = `math/report.json` `modes.*.rtp/maxWin` → birebir |
| 24 | Every payout shown | PASS | "Paytable" 10 ödeyen sembol, 6/5/4/3 sütunu, değerler doğrudan `E.T.pay` (`oyun.js:117`), bahse göre tutar `M.payout(bet, x100)` (`arayuz.js:367-372`); cümle "pay of one way for the current bet" tabloyla uyumlu (`oyun.js:121`). WILD'ın ödemediği yazılı (`oyun.js:127`). Öneri 1'e bkz. Çalışırken doğrulanacak: grup `kurallar` |
| 26 | Win combinations | PASS | Ways (6×5, 15,625), soldan bitişik 3-6, her satır (`oyun.js:121-122`) = `engine.js:215-237`; damga çarpanı makaradaki sayıya **eklenir**, makaralar arası çarpılır (`oyun.js:127` = `engine.js:225,228`); WILD yalnız 2-6. makara, makara başına en çok 1 (`engine.js:201` `c > 0 && !hasWild`); bonusta spin kazancı × Overdue oranı (`oyun.js:122` = `engine.js:251`); maks.'ta tur biter (`oyun.js:123` = `engine.js:254,297`) |
| 27 | Every mode described with cost | PASS | `index.json`'daki 6 modun hepsi menüde + "Modes" tablosunda maliyetiyle (çarpan RGS `gameModes`'tan, yoksa motordan, `kabuk.js:146`; `engine.js:88` = index.json: 1, 2, 75, 100, 300, 260) ve "Features"'ta açıklamasıyla (`oyun.js:130-135`; Final Notice "75× the bet", Mystery "260× the bet", Late Notice "2× the bet per spin" metinde de). Gizli Repo King satılmaz, menüde ve tabloda yok (`kabuk.js:151`), kurallarda anlatılır (`oyun.js:132`) |
| 29 | Free games explained | PASS | `oyun.js:128-132`: 3 / 4 / 5-6 BONUS → Tow Night (10) / Impound (12) / Repo King (10) = `engine.js:77,108`; Tow Night/Impound'da 2+ BONUS +3 spin, en çok 30 = `engine.js:291-295`; Repo King'de BONUS yok = `engine.js:273`; etiket sayısı 3/2/3 ve çekilen semboller (Ten-Jack-Queen / …King / Bathtub) = `T.need`, `T.level` (`engine.js:78-79`); oran merdivenleri `×5→×6→×9→×13`, `×6→…→×28`, `×6→×9` = `engine.js:81`; yapışkan damga +1, en çok ×3 / ×4 = `engine.js:82-83,268-271`; Repo King tabanı 450× (açılış spini dahil) = `engine.js:298-301`, tabloda Repo katmanının en küçüğü **450×** (base, latenotice, mysterylot; `ho-tier.js`). Çalışırken doğrulanacak: grup `bonus`, `haciz`, `repo` |
| 235 | Every control explained | PASS | Kitin "Controls" bölümü (`arayuz.js:383`, `metin.js:44-51`): spin/slam, bahis −/+ ve tutara dokunma, autoplay, turbo, özellikler (açık özelliği kapatma dahil), skip, menü, ses. Oyuna özel düğme yok (sahne yalnız dokunma = slam, `kabuk.js:981-984`); tam ekran düğmesi yok |
| 185 | Disclaimer | PASS | `metin.js:52` `rules.disc`: arıza, bağlantı, yeniden yükleme, çok oyun üzerinden beklenen dönüş, görsel temsil, RGS tutarı, "TM and © 2026 Engine" = istemdeki metnin bütün maddeleri; "General" bölümünün sonunda her dilde ve social'da (`kabuk.js:158`, `arayuz.js:384`) |
| 266 | Chances accurate | PASS | Mystery Lot "3 Tow Night 60%, 4 Impound 32%, 5 Repo King 8%" (`oyun.js:56,134`, değerler `T.mystery`'den `oyun.js:22`) = yayın tablosu katman payları **%59,99999 / %31,99999 / %8,00000** (`ho-tier.js`, `lookUpTable_mysterylot_0.csv` id 1… / 10000001… / 20000001…) = `report.json` `mysteryOutcomes`. "reels 1 and 2 always show a BONUS" = `engine.js:176`; "no empty outcome" = katmanlar 3/4/5 (`engine.js:150-151`); "slow down (not in super turbo)" = `sahne-oyun.js:344` (`turbo === 2 ? null`). Late Notice "about 14 times as often" (`oyun.js:25,44,135`): Tow Night olasılığı latenotice 1/95,93 ÷ base 1/1324,56 = **13,8** (bütün bonuslar 13,7) → "about 14" doğru. Çalışırken doğrulanacak: grup `mystery`, `ante` |
| 193 | Laptop 1024×576 | NEEDS A HUMAN | Yatay/dikey tasarım kodda (`sahne-oyun.js:61` `land: [1280, 720], port: [720, 1280]`); bu oyunda boyut koşusu yok. Çalışırken doğrulanacak: grup `boyut` + göz |
| 195 | Popout S/L | **AT RISK** | Kit kopyası güncel 0.4.0'ın gerisinde (panel ölçümü düzeltmesi yok), 5 öğeli uzun açıklamalı menü; yukarıdaki bulgu |
| 194 | Mobile 425×812 | NEEDS A HUMAN | Dikey tasarım kodda (`sahne-oyun.js:61`); dokunarak tur denenmedi. Çalışırken doğrulanacak: grup `boyut` + gerçek telefon |
| 223 | Double-tap zoom | PASS | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | Oyunun bütün metinleri İngilizce; `ho-social.js`: 67 oyun metninde (normal + social) `undefined`, `NaN`, `null`, `{…}` yok; eksik anahtar ham görünmez (`metin.js:241`). Çalışırken doğrulanacak: grup `kurallar` |
| 240 | Invalid language | PASS | `launch.js:32,36` bilinmeyen kod → `en`; `metin.js:237` sözlükte olmayan dil → `en`, eksik anahtar boş değil İngilizceye düşer (`metin.js:239-241`) |
| 77 | Social wording | PASS | Kitin listesiyle (`metin.js:185-210`, STAKE + EK) tarama (`ho-social.js`, kitin `oyunMetinleri` + `sosyalBul`): oyunun **67 social metni** (mod adları/kimlikleri/cümleleri/etiketi, 3 bonus kartı, 3 panel, giriş kartı, social kurallar, sembol adları) → **0**; kit sözlüğü social **186 anahtar** → **0**. Her oyuncu metninin elle yazılmış social ikizi var (`oyun.js:35` `ikiz`, `:116` `S(…)`): "bet/pay/pays/buy/bought/costs" normalde var (21 yer), social'da yok. Resimlerdeki yazılar okunmadı (kişi listesi 5). Çalışırken doğrulanacak: grup `social` (`Kabuk.sosyalTara()`) |
| 78 | SC/GC, no $ | PASS | `money.js:22` XGC `GC`, XSC/XEC `SC`, 2 ondalık, tutardan sonra; sahne rakamları simgeyi atar (`oyun.js:91`); oyun kodunda sabit `$` yok. Çalışırken doğrulanacak: grup `social` (`currency=XGC`) |
| 225 | Mode names social | PASS | Base game, Late Notice, Final Notice, Tow Night, Impound, Mystery Lot, Repo King; kimlikler `base, latenotice, finalnotice, townight, impound, mysterylot` (+ gizli `repo`); etiket "1 SPIN" → yasak kelime yok, her yerde aynı (`engine.js:96-104`, `oyun.js:42-58`) |
| 188 | Replay no restricted words | PASS | Replay kartı social'da "Base Play / Feature Multiplier / Total Play Worth / Final Multiplier", not "…Nothing will be played." (`metin.js:154-155`); mod adı temiz; kabuk her mod için replay kartını `sosyalTara`'ya katar (`kabuk.js:917`). Çalışırken doğrulanacak: grup `replay`, `social` |
| 171 | Replay loads and plays | PASS | `launch.js:46-55` replay; `client.js:136-150` yalnız `GET /bet/replay/{game}/{version}/{mode}/{event}`, cüzdan yöntemi yok; `kabuk.js:1036-1047` önce kart + "Start Replay", `:828-836` tur sahnede; `S.faz = 'replay'` → `bosta()` yanlış (`kabuk.js:362`): spin/alım/bahis/otomatik kapalı (`:727,749,766,787`); yükleme hatası → hata kartı (`:1040`). Çalışırken doğrulanacak: grup `replay` |
| 172 | Optional params | PASS | `amount` geçersizse 1.00 (`launch.js:53`, `kabuk.js:1039`), `currency` yoksa USD / social'da XGC (`kabuk.js:312`), `lang` (`launch.js:36`); bahis kartta hep görünür (`arayuz.js:322`) |
| 173 | Watch again | PASS | Bitince kart "Play Again" ile yeniden açılır (`kabuk.js:836` `replayKart(true)`, `arayuz.js:327` `rp.again`) |
| 174 | Cost and multiplier | PASS | Altı satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost (= amount × costMultiplier), Payout Multiplier, Total Win; tutarlar `full` (`arayuz.js:320-323`); çarpan replay yanıtından (`kabuk.js:1041`) |
| 243 | Replay at 400×225 | NEEDS A HUMAN | Kart kodu aynı; buns 3.3.0 görünümünde bu oyunun 400×225 replay kartı çekilmedi ([195] kit farkı bu kartı da etkileyebilir) |
| 20 mod | Mod sınırı | PASS | 6 mod (`publish/index.json`); tablolar id sırasında (`ho-math.js` `ordered: true`) |
| Ek | Yalnız statik dosya | PASS | `index.html:27-40` yalnız yerel betikler (PixiJS `sahne/lib/`); fontlar `ui/gorunum/fonts/` (`skin.css` `url("fonts/…")`), `@import` yok; sahne yalnız yerel JSON çeker (`sahne-oyun.js:73-76,91`) |
| Ek | Kazançlar kurallarla aynı | PASS | `ho-replay.js`: 6 modda 384 tablo satırı (her modun maks. kazanç satırları dahil) motorla yeniden üretildi, **0 fark**; sahne kazancı kitaptan (`sahne-oyun.js:434-450`, atlamada da `:626-631`), kabuk RGS tutarını gösterir (`kabuk.js:632-635`). Çalışırken doğrulanacak: gruplar `tur bonus notice mystery repo alim maks` |
| Ek | Konsol hataları | NEEDS A HUMAN | Koşu yok; `checks.js` her grupta `hataYok()`. Not: `oyun.js:98` `patla=1` test anahtarı canlı adreste de sahneyi bilerek bozar (tur yine kapanır, `kabuk.js:686-690`); öneri 3 |

## Kişinin bakacakları
1. **[193] 1024×576:** açılış, bir spin, haciz (SEIZED) sahnesi, Overdue rozeti, özellik menüsü ve onay kartı; bar düğmeleri üst üste binmiyor, sırtlan ve vinç bar bölgesine inmiyor (Genie dersi: barın üstünde nefes payı).
2. **[195] 400×225 ve 800×450 (kit güncellendikten sonra):** özellik menüsündeki 5 kartın fiyatı ve düğmesi tam görünüyor mu (yüksek bahis × 300, XGC ile de); onay, autoplay, bahis seçici, kurallar kesilmeden sığıyor mu.
3. **[219] uzun simgeler:** CAD/MXN/USDT/BTC ile bakiye, bahis, kazanç alanı (özellikle `1,234.567800 BTC`), 400×225'te de.
4. **[194] gerçek telefon 425×812, `device=mobile`:** dokunarak spin, menü, onay, bonus kartı; dikey düzende tahta ve sırtlan görünüyor.
5. **[217]/[213]/[77] resimler:** semboller, sırtlan kuklası, bonus amblemleri (`assets/art/bonus/*.webp`), arka plan; resimlerde yazı varsa (`assets/art/giris/ad_*.webp`: tow, impound, repo, freespins, seized, notice; `sym/wild.webp`, `sym/bonus.webp`, logo) social yasak kelimesi taşımıyor.
6. **[253]** Stake'te haciz/çekici/sırtlan temalı ya da "ways + sembol çekme" mekanikli çok benzer bir oyun var mı.
7. **[243]** `replay=true` + `social=true&currency=XSC` ile 400×225'te kart, Start Replay, Play Again.
8. **[107]** sesi kapatıp bonus geçişi, Repo King müziği (`music_hidden`), haciz ve büyük kazançta kulakla dinle. Ses paketi ara paket (ödünç); son paket gelince `tools/ses-denetim.js` yeniden.

## Düzeltilmesi gerekenler
**Zorunlu:** yok (FAIL yok).

**Göndermeden önce:** [195] — `node tools/kit-kur.js buns`, sonra `node tools/checks.js` tam koşu (özellikle `kurulum popout boyut alim replay social kurallar hata`). `qa/checks/checks.json` olmadan bu denetimdeki davranış PASS'leri yalnız koda dayanıyor.

Küçük öneriler (hakem büyük olasılıkla takılmaz, ucuz; yalnız `game/oyun.js`, normal ve social ikizi birlikte):
1. **[24] ödemeyen semboller:** BONUS beacon (`oyun.js:128`) ve SEIZED tag (`oyun.js:129`) açıklamasında "pays nothing / has no win of its own" yok (WILD'da var, `:127`). Social ikizi "has no win of its own".
2. **Panel cümlesi:** `oyun.js:79` "The hyena slams stamps with ×2 and ×3 onto the board." Final Notice'te damgalar ×25'e (`engine.js:55`), Repo King'de ×4'e çıkıyor; "×2, ×3 and more" gibi yazılabilir.
3. **Test anahtarı:** `oyun.js:98` `patla=1` canlı adreste de çalışır; yalnız önizlemede (`!Q.get('sessionID')`) etkin olsun.

## Aşama B sonu güncellemesi (4 Aralık 2026, ajan)
- **[195] Popout: PASS.** Kit kopyası yenilendi (`kit-kur buns --tam --ikinci yok`, core 0.4.0 + buns 3.3.0; `checks.js kurulum` "byte copy" yeşil).
  `checks.js popout` grubu kitin kendi `__popOlc` ölçüsüyle 400×225, 640×360 ve 800×450'de özellik menüsü, onay, ayarlar ve kuralları
  açılış animasyonu bittikten sonra ölçüyor: 12/12 yeşil (taşma yok, kesilme yok, düğmeler erişilebilir, yazı ≥ 9 px).
- Tam davranış koşusu `qa/checks/checks.json`: **127 kontrol, 0 hata** (kurulum, açılış, kurallar, tur, bonus, skip, slam, turbo, otomatik,
  alım, ante, replay, social, büyük, maks, boyut, marka, haciz, mystery, repo, notice, popout, hata, temizlik).
- Güncel özet: **36 PASS · 0 FAIL · 0 AT RISK · 5 NEEDS A HUMAN** (insan gerektirenler değişmedi: sesler kulakla dinlenmedi, gerçek telefon,
  Safari/Firefox, Studio RGS, 400×225 replay kartı gözle).
