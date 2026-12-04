# Alligator Distillery — Engine AI review öz denetimi (orkestra/burst/ai-review/prompt.md, 4 Aralık 2026)

**Oyun:** Alligator Distillery (BunsGame, BG45), `BunsGame/oyun15`, ön yüz 1.0.0 (`game/oyun.js:13`), ui-core 0.4.0 + buns görünüm 3.3.0
(`game/ui/SURUM.json`). `engine.js` = `game/engine.js` (SHA-256 `94e4c150…`, `math/report.json` `engineSha256` ile aynı).
**Yöntem:** istemin Part 3 listesi (41 numaralı madde + "Also worth checking" + 20 mod sınırı). Kanıt üç kaynaktan: kod okuması, oyunun
gerçek sahnesiyle sahte RGS üzerinde tam davranış koşusu `qa/checks/checks.json` (`node tools/checks.js`, gruplar aşağıda "grup X";
tam koşu 2026-12-04 18:46 UTC: **205 kontrol, 0 hata**) ve kitin kendi testi `studio-kit/kits/ui-core/qa/kabuk/ozet-buns.txt`
(kabuk-test, buns, 4 Ara 10:51, **479/479**, popout 112/112).
**Kit kanıtı neden geçerli:** `game/rgs/{client,launch,money}.js` ve `game/ui/{kabuk,arayuz,metin}.js` + `arayuz.css` SHA-256'ları
oyun14 (Peacock Limelight) kopyalarıyla ve `studio-kit/kits/ui-core` ile **bayt bayt aynı** (kabuk `380020fd…`, arayuz `ccded1dc…`,
metin `e4f7d863…`, client `09975125…`, launch `34f6de13…`, money `83edeff8…`); `game/ses/ses.js` de aynı (`fc37fc0f…`). Kitin davranışı
(bahis merdiveni, açık tur, para, hata, boşluk, autoplay, replay kartı) bu yüzden oyun14'teki ve kabuk-test'teki kanıtla taşınır.
Oyuna özel her iddia (`oyun.js`, `sahne-oyun.js`, `index.html`, matematik) oyun15'in kendi dosyasından okundu.
oyun15'in `checks.js`'inde oyun14'teki `inceleme` ve `popout` grupları **yok**; o maddeler kit testi + kod okumasıyla kanıtlandı ya da kişiye bırakıldı.

## Özet
**35 PASS · 0 FAIL · 0 AT RISK · 6 NEEDS A HUMAN · 0 N/A** (41 numaralı madde). İlk yazımda [77] FAIL ve [188] AT RISK idi;
metinler düzeltildi, tam koşu yeşil (aşağıda). Bu belge için ayrıca tarayıcı açılmadı.
Ek maddeler: 20 mod sınırı PASS (6 mod), yalnız statik dosya PASS, kazançlar kurallarla aynı PASS, konsol hatası PASS ((tam koşu 205/0): her grupta "no page error").

## Önce başarısızlar
**[77] All text uses social wording: PASS (düzeltildi)**
- **Bulunan:** `oyun.js`'in social ikizi yok (tek metin, `oyun.js:8` "one text serves both modes" diyor). Ama kitin kendi tarayıcısı
  (`Arayuz.metin.findRestricted`, `Kabuk.oyunMetinleri(oyun, { social: true })`; düğümde, tarayıcısız çalıştırıldı) social modda oyuncunun
  okuduğu 69 metinde **6 yasak kelime** buldu: **PAYS, PAYING, PAY**.
  - `oyun.js:42` One Jug menü satırı: "… Pays at least 12×."
  - `oyun.js:55` Hundred Proof bonus kuralı: "… Heat on. Pays at least 405×."
  - `oyun.js:117` kurallar WILD: "… stands in for every paying symbol …"
  - `oyun.js:120` kurallar Bayou Proof: "… Win = pay × gauge × Heat."
  - `oyun.js:121` kurallar Hundred Proof: "The feature never pays less than 405×"
  - `oyun.js:122` kurallar One Jug: "It never pays less than 12×"
- **Düzeltme (`game/oyun.js`):** kelimeyi her iki modda geçerli bir sözle değiştir: "Wins at least 12× / 405×", "every winning symbol"
  (ya da "every symbol of the win table"), "Win = cluster win × gauge × Heat", "never wins less than". Sonra `node tools/checks.js acilis social sosyal`.
- **Sonuç:** metinler "Wins at least", "every regular symbol", "Win = cluster win × gauge × Heat", "never wins less than" oldu;
  tam koşuda `social`, `sosyal` (816 metin, yasak söz yok; kabuk uyarısı yok) ve `acilis` yeşil.
- Eski tahmin: süren koşuda grup `social` ("the shell finds no restricted word in the game's …"), grup `sosyal` ("no restricted phrase in
  any text a player can read", "the shell has no warning") ve belki `acilis` ("no warnings from the shell") bu yüzden FAIL verecek.

**[188] The replay has no restricted words: PASS (düzeltildi)**
- **Bulunan:** replay kartı kitin social adlarını kullanır (kabuk-test `replay` "social replay card: Stake.us names") ve mod adları temiz.
  Ama replay'de oyun bilgisi ya da Hundred Proof'un bonus metni açılırsa [77]'deki metinler orada da görünür.
- **Sonuç:** [77] düzeldi; grup `social` social replay kartını (XGC, Mystery Jug) açtı, tarama temiz. Önceki öneri: [77] düzelince kendiliğinden kapanır; ardından `replay=true&social=true&currency=XSC` ile bir Mystery Jug → Hundred Proof turu.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | kit `rgs/client.js` `/wallet/authenticate`, host yalnız `rgs_url`'den (`launch.js:22` şemasızsa `https://`); grup `acilis` "balance and bet come from the RGS" (tam koşu 205/0) |
| 274 | Invalid rgs_url | PASS | `launch.js` bayt bayt oyun14'teki (orada `rgs_url=example.com` koşuldu, PASS); kabuk-test `acilis` "invalid launch: fatal card", `hata` "authenticate fails: fatal card instead of the game"; oyunda sabit host yok (`http(s)://` yalnız `launch.js:22,24`) |
| 183 | Bet sends play | PASS | grup `tur` "losing spin: one play request" (tam koşu 205/0); motorun 15 olay türünün hepsinin işleyicisi `sahne-oyun.js:641` `OLAY` (reveal, tumble, win, boil, heat, jug, mystery, spinEnd, fsTrigger, fsSpin, retrigger, topUp, wincap, fsEnd, finalWin); grup `ses` "every engine event type has a handler" |
| 275 | No Stake Engine loader | PASS | `game/`'de "powered by stake / engine-loader" yok (yalnız iki kod yorumu: `engine.js:2`, `ui/metin.js:185`); açılış kitin kendi giriş ekranı |
| 213 | Title | PASS | "Alligator Distillery" (`index.html:6`, `oyun.js:13`): Gates of / Bonanza / Megaways / Rush / Olympus / Kraken / RTP yok |
| 217 | Offensive content | NEEDS A HUMAN | kaçak içki (moonshine) imbiği teması: "XXX Jug", "Revenue Cap", "Hundred Proof"; timsahın sırtında askılı çifte tüfek (kapak `store/fg-*.png`, TASARIM §6). Kan, cinsellik, çocuk yok; alkol + silah kişide |
| 253 | Distinct from existing titles | NEEDS A HUMAN | 7×6→7×8 cluster + kapağı kalkan pencere + basınç göstergesi (Pressure Boil); benzer oyunla kıyas kişide |
| 242 | Bet parameters from authenticate | PASS | kabuk-test `acilis` "bet ladder = RGS betLevels", "ladder ends: minus disabled"; oyun14'te aynı kitle [242] koşuldu; `oyun.js:35` `onizlemeBahisleri` yalnız sessionID'siz önizlemede |
| 187 | Active round restores bet | PASS | kit `kabuk.js:1072` `round.active` → `round.amount`; kabuk-test `devam` 8/8 "resumed round: its bet is the bet" |
| 219 | Currencies | PASS | kit `rgs/money.js` (bayt bayt aynı); kabuk-test `jpy` 6/6, `paragoster` (KWD, XGC, XSC); oyun14'te aynı dosyayla 9 para birimi koşuldu; sahne rakamları kitin `ui.para`'sından (`oyun.js:83`) |
| 273 | Sub-cent payouts | PASS | grup `tur` "sub-cent win shown with every decimal the RGS pays", grup `altsent` (bakiye 2 ondalık kesilir, kazanç tam) (tam koşu 205/0) |
| 221 | Zero-win no end-round | PASS | grup `tur` "losing spin: one play request, no end-round" (tam koşu 205/0); kit `kabuk.js:6` "end-round only for an active round" |
| 222 | Insufficient balance | PASS | kabuk-test `hata` "balance below the bet: notice, no play request", `alim` "a card the balance cannot cover: no play", `ackapa`, `otomatik`; grup `hata` "a refused play is not sent again" (tam koşu 205/0) |
| 228 | Space bar | PASS | kit `kabuk.js:1012` dinleyici `window`'da; kabuk-test `bayrak` "without the flag Space spins", `slam` "Space spins" |
| 227 | No scroll | PASS | `index.html:8-9` `overflow:hidden`, `#wrap position:fixed`; grup `boyut` "nothing scrolls" (5 boyut) (tam koşu 205/0) |
| 104 | Autoplay confirmation | PASS | kabuk-test `otomatik` "autoplay picker: … start disabled until a count is picked"; grup `otomatik` (tam koşu 205/0) |
| 31 | High-cost modes | PASS | One Jug 60×, Full Boil 104×, Bayou Proof 305×, Mystery Jug 270× (`publish/index.json`); grup `alim` "confirmation before anything is bought"; aç/kapa modlarda kabuk-test `ackapa` "toggle confirmation: per-spin price"; grup `onejug`/`mystery` (tam koşu 205/0) |
| 107 | Sound off | PASS | tek ses motoru (`game/ses/ses.js`, oyun14 ile aynı); `oyun.js:103` `sesAyar` → `Ses.sessiz`; grup `ses` "one engine for shell and stage" (tam koşu 205/0); kabuk-test `ayar` "sound button mutes" |
| 25 | RTP and max win | PASS | kurallar mod tablosu (kit `kabuk.js:142`, `rtp()` `report.json`'dan): 6 modun hepsi %96,69, maks. 5.000×; "How to win" de "Maximum win: 5,000×" (`oyun.js:114`) |
| 24 | Every payout shown | PASS | 10 sembol × 7 küme boyu (5 … 17+), değerler `T.pay`'den (`oyun.js:109`); grup `kurallar` "the pay table shows amounts for the bet (70 cells)" |
| 26 | Win combinations | PASS | "How to win" (`oyun.js:111-114`): 5+ yan yana / alt alta küme, tumble, her 2. tumble'da Pressure Boil, merdiven `E.LADDER`; motor başlığıyla (`engine.js:4-15`) aynı |
| 27 | Every mode described with cost | PASS | açıklama "Features"te (`oyun.js:119-124`), bedel kurallar mod tablosunda (Mode / Cost / RTP / Max win: 2×, 60×, 104×, 305×, 270×, kit `arayuz.js:379`). Not: oyun14 bedeli özellik cümlesine de yazmıştı; burada yalnız tabloda |
| 29 | Free games explained | PASS | 3/4/5+ BONUS → Full Boil 10 / Bayou Proof 12 / Hundred Proof 10 spin, retrigger 2+ BONUS +3 (en çok 30), Hundred tabanı 405×; `E.T`'den, motorla aynı (`engine.js:298-301`) |
| 235 | Every control explained | PASS | kitin "Controls" bölümü (`tuslar`); oyuna özel düğme yok (timsaha dokunmak yalnız süs tepkisi, grup `dokun`) |
| 185 | Disclaimer | PASS | kitin `rules.disc` metni (`ui/metin.js:52`), "General" bölümü; "Malfunction voids all wins and plays" `oyun.js:114`'de de |
| 266 | Chances accurate | PASS | kurallar ve menü "60 / 32 / 8 %" (`T.mystery`) = `report.json` `mysteryOutcomes` share 0,60 / 0,32 / 0,08; grup `mystery` "BONUS on the board = the outcome" (tam koşu 205/0) |
| 193 | Laptop 1024×576 | NEEDS A HUMAN | kabuk-test `popout` 1024×576'da bütün paneller yeşil; `ui-olcum` 10 boyut (tam koşu 205/0); oyunun sahnesi 1024×576'da gözle bakılmadı |
| 195 | Popout S/L | NEEDS A HUMAN | kabuk-test `popout` 112/112 (320×180 … 1024×576; menü, onay, kurallar, ayarlar, replay kartı); oyun15'in kendi metinleriyle ölçen popout grubu yok. Menü metinleri oyun14'tekinden kısa, kart sayısı aynı (5) |
| 194 | Mobile 425×812 | NEEDS A HUMAN | grup `dikey` 720×1280 / 390×844, grup `maskot` (timsah ekran dışına çıkmıyor) (tam koşu 205/0); gerçek telefonda dokunarak denenmedi |
| 223 | Double-tap zoom | PASS | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | bütün oyun metinleri İngilizce; düğümde tarandı, `undefined`/`NaN`/`{…}` yok |
| 240 | Invalid language | PASS | `launch.js:32-36` bilinmeyen dil → `en`; `metin.js:4` katman en'e düşer, ham anahtar göstermez; oyun14'te aynı dosyalarla `lang=zz` koşuldu |
| 77 | Social wording | PASS | metinler düzeltildi; grup `social` + `sosyal` yasak söz yok (tam koşu 205/0) |
| 78 | SC/GC, no $ | PASS | oyun metinlerinde `$` yok (düğüm taraması); grup `sosyal` "social mode (XGC): no "$" on any screen" (tam koşu 205/0); kabuk-test `paragoster` XGC/XSC |
| 225 | Mode names social | PASS | Base game, Swamp Fire, One Jug, Full Boil, Bayou Proof, Mystery Jug (+ gizli Hundred Proof); etiket "1 SPIN", "10 SPINS"; taramada mod adlarında yasak kelime yok |
| 188 | Replay no restricted words | PASS | [77] düzeldi; grup `social` social replay kartı (tam koşu 205/0) |
| 171 | Replay loads and plays | PASS | grup `replay` "the engine-found round is played on the stage, no wallet call" (tam koşu 205/0); kabuk-test `replay` 18/18 |
| 172 | Optional params | PASS | kit `launch.js` varsayılanları; kabuk-test `replay` "replay link without amount / currency: 1.00 USD" |
| 173 | Watch again | PASS | kabuk-test `replay` "Play Again plays it again" (oyun15 `replay` grubu bunu ayrıca denemiyor) |
| 174 | Cost and multiplier | PASS | grup `replay` "the card is up before anything plays; six rows" (tam koşu 205/0); kabuk-test "bought mode: cost multiplier and total from the RGS" |
| 243 | Replay at 400×225 | NEEDS A HUMAN | kabuk-test `popout` "replay card 400x225" yeşil; oyunun replay'ine 400×225'te gözle bakılmadı |
| 20 mod | Mod sınırı | PASS | 6 mod (`publish/index.json`) |
| Ek | Yalnız statik dosya | PASS | `index.html` yalnız yerel dosya yükler; `game/`'de dış adres yok (yalnız `launch.js` RGS adresi) |
| Ek | Kazançlar kurallarla aynı | PASS | `math/verify.log` "All checks passed." (6 mod %96,69); grup `kurulum` "every book ends with finalWin = payoutMultiplier" (tam koşu 205/0); `tur`/`bonus`/`maks` kitap tutarını öder |
| Ek | Konsol hataları | PASS | her grupta "no page error" (tam koşu 205/0) |

## Kişinin bakacakları
1. **[217]/[213]** semboller, timsah, bonus amblemleri ve kapak: alkol (moonshine) ve tüfek uygun mu, resimlerde social yasak kelime var mı.
2. **[253]** Stake'te timsah / bataklık / moonshine temalı çok benzer oyun var mı.
3. **[193]** 1024×576: açılış, bir spin, Pressure Boil'da kapak kalkışı (7×8), Bayou Proof termometresi, alım menüsü.
4. **[195]** 400×225 ve 800×450: alım menüsü (5 kart, en uzun satır One Jug), onay, kurallar; düğmeler kesik mi.
5. **[194]** gerçek telefon 425×812, `device=mobile`: dokunarak spin, menü, onay, bonus kartı.
6. **[243]** `replay=true&social=true&currency=XSC` 400×225 kartı gözle ([77] düzeldikten sonra).
7. Sesler kulakla dinlenmedi (`qa/ses/oyun/ses-denetim.md` yalnız ölçüm: kırmızı 0, sarı 17; arayüz paketi kırmızı 0, sarı 7).

## Düzeltilmesi gerekenler
Yapıldı: **[77]** `game/oyun.js:42, 55, 114, 117, 118, 119`'daki PAY / PAYS / PAYING (yukarıdaki öneri), sonra `checks.js acilis social sosyal`
ve [188] için bir social replay. İsteğe bağlı: [27] bedeli oyun14'teki gibi özellik cümlesine de yaz ("Costs 104× the bet" / social: "Can
be played for 104× the play amount"; bu da social ikiz ister).
