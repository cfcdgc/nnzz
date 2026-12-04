# Peacock Limelight — Engine AI review öz denetimi (orkestra/burst/ai-review/prompt.md, 4 Aralık 2026)

**Oyun:** Peacock Limelight (BunsGame, BG43), `BunsGame/oyun14`, ön yüz 1.0.0 (`game/oyun.js:14`), ui-core 0.4.0 + buns görünüm 3.3.0
(`game/ui/SURUM.json`). `engine.js` = `game/engine.js` (SHA-256 `5b1d6e5f…`, `math/report.json` `engineSha256` ile aynı).
**Yöntem:** istemin Part 3 listesi (41 numaralı madde + "Also worth checking" + 20 mod sınırı). Kanıt iki kaynaktan: kod okuması ve
oyunun gerçek sahnesiyle sahte RGS üzerinde tam davranış koşusu `qa/checks/checks.json` (`node tools/checks.js`, gruplar aşağıda
"grup X"). Ekran ölçüleri `qa/ui-olcum/buns/`, ses `qa/ses/`, kanıt paketi `qa/kanit/`.

## Özet
**36 PASS · 0 FAIL · 0 AT RISK · 5 NEEDS A HUMAN · 0 N/A** (41 numaralı madde).
Ek maddeler: 20 mod sınırı PASS (6 mod), yalnız statik dosya PASS, kazançlar kurallarla aynı PASS, konsol hatası PASS (her grupta "no page error").

## Önce başarısızlar
FAIL yok. Aşama B sırasında bulunan tek hata düzeltildi: **[27]** kurallardaki Fan Dance ve Grand Revue açıklamasında fiyat yoktu
(`checks.js inceleme` FAIL). `game/oyun.js` özellik satırlarına "Costs 28× / 121× the bet" (social: "Can be played for … the play
amount") eklendi; tam koşu yeniden yeşil.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | kit `rgs/client.js` `/wallet/authenticate`; grup `acilis` "balance and bet come from the RGS" |
| 274 | Invalid rgs_url | PASS | grup `inceleme` "[274] rgs_url=example.com: a clear error, nothing played, no call reaches the real RGS" |
| 183 | Bet sends play | PASS | grup `tur` "losing spin: one play request"; motorun bütün olay türlerinin işleyicisi `sahne-oyun.js` `OLAY` (reveal, fan, bow, win, fsTrigger, fsSpin, retrigger, floor, wincap, fsEnd, finalWin) |
| 275 | No Stake Engine loader | PASS | grup `inceleme` "[275] static files only and no Powered by Stake Engine loader"; açılış kitin kendi giriş ekranı |
| 213 | Title | PASS | "Peacock Limelight": Gates of / Bonanza / Megaways / Rush / Olympus / Kraken / RTP yok |
| 217 | Offensive content | NEEDS A HUMAN | tavus kuşu kabare şovcusu; bacaklar kuş bacağı, dekolte yok, kapalı pullu korse (şef notu 1). Resimlere kişi bakmalı |
| 253 | Distinct from existing titles | NEEDS A HUMAN | 6×5 hat slotu + kuyruktan uçan çarpanlı WILD tüyler (Fan Spread) + Limelight çarpanı; benzer oyunla kıyas kişide |
| 242 | Bet parameters from authenticate | PASS | grup `inceleme` "[242] opens on defaultBetLevel, stops at both ends, sends only listed levels" |
| 187 | Active round restores bet | PASS | kit `kabuk.js` `round.active` → `round.amount` (oyun13 denetimindeki 0.4.0 kodu, bayt bayt aynı kit; grup `kurulum` "byte copy") |
| 219 | Currencies | PASS | grup `inceleme` [219]: USD, EUR, CAD, MXN, JPY (0 ondalık), USDT, BTC (6 ondalık), XSC, XGC; simge ve ondalık doğru |
| 273 | Sub-cent payouts | PASS | grup `tur` "sub-cent win shown with every decimal ($0.035)" ve "sub-cent balance shown in 2 decimals, cut ($999.93)" |
| 221 | Zero-win no end-round | PASS | grup `tur` "losing spin: one play request, no end-round" |
| 222 | Insufficient balance | PASS | grup `inceleme` "[222] zero balance: no /wallet/play leaves the browser (SPIN, Fan Dance) and the player is told" |
| 228 | Space bar | PASS | grup `inceleme` "[228] the space bar plays one round" |
| 227 | No scroll | PASS | `index.html:8-9` `overflow:hidden`, `#wrap position:fixed`; grup `boyut` "nothing scrolls" (4 boyut) |
| 104 | Autoplay confirmation | PASS | grup `inceleme` "[104] one press of autoplay opens its panel and plays nothing"; grup `otomatik` |
| 31 | High-cost modes | PASS | bow 66×, dance 28×, revue 121×, mystery 116× onaylı; grup `alim` "confirmation before anything is bought"; popout'ta onay kartı ölçüldü |
| 107 | Sound off | PASS | tek ses motoru (`game/ses/ses.js`), grup `acilis` "sound: one engine for shell and stage"; ses düğmesi kitten |
| 25 | RTP and max win | PASS | grup `inceleme` "[25] the rules state every mode RTP (report.json) and the max win 5,000×": her modda %96,69 |
| 24 | Every payout shown | PASS | grup `kurallar` "the pay table shows amounts for the bet (36 cells)" |
| 26 | Win combinations | PASS | kurallar "How to win": hatlar soldan, WILD çarpanları, Limelight; değerler `E.T`'den |
| 27 | Every mode described with cost | PASS | düzeltmeden sonra grup `inceleme` "[27] every mode has its cost in the rules" (ante 2×, bow 66×, dance 28×, revue 121×, mystery 116×) |
| 29 | Free games explained | PASS | kurallar: 3/4/5+ spot → Fan Dance / Grand Revue / Full Plumage, spin sayıları ve retrigger `E.T`'den; Full Plumage tabanı yazılı (grup `taban`) |
| 235 | Every control explained | PASS | kitin "Controls" bölümü; oyuna özel düğme yok |
| 185 | Disclaimer | PASS | kitin `rules.disc` metni, "General" bölümünde; grup `inceleme` [27] satırı "Disclaimer / Malfunction voids" metnini de arar |
| 266 | Chances accurate | PASS | grup `inceleme` "[266] Mystery Curtain shares in the rules = the published table" |
| 193 | Laptop 1024×576 | NEEDS A HUMAN | `ui-olcum` 10 boyut yeşil (bar, paneller); oyunun sahnesi 1024×576'da gözle bakılmadı |
| 195 | Popout S/L | PASS | grup `popout`: 400×225, 640×360, 800×450'de özellik menüsü, onay, ayarlar, kurallar; taşma/kesilme yok, düğmeler erişilebilir, yazı ≥ 9 px |
| 194 | Mobile 425×812 | NEEDS A HUMAN | grup `boyut` 390×844 düzen yeşil; gerçek telefonda dokunarak denenmedi |
| 223 | Double-tap zoom | PASS | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | bütün oyun metinleri İngilizce; grup `inceleme` [240] satırı `undefined/NaN/{…}` arar |
| 240 | Invalid language | PASS | grup `inceleme` "[240] lang=zz: loads in English" |
| 77 | Social wording | PASS | grup `social` "the shell finds no restricted word in ANY game text"; her oyuncu metninin social ikizi var (`oyun.js` `ikiz`, `S(…)`) |
| 78 | SC/GC, no $ | PASS | grup `social` "clean, no $ in XGC"; [219] XSC/XGC |
| 225 | Mode names social | PASS | Base game, Front Row, Final Bow, Fan Dance, Grand Revue, Mystery Curtain (+ gizli Full Plumage); etiket "1 SPIN"; yasak kelime yok |
| 188 | Replay no restricted words | PASS | grup `inceleme` "[188][174][243] social replay at 400x225: no restricted word, no $, cost 28.00 SC" |
| 171 | Replay loads and plays | PASS | grup `replay` + `inceleme` "[171][173] the replay plays the Fan Dance round, no wallet call" |
| 172 | Optional params | PASS | kit `launch.js` amount/currency/lang varsayılanları (kit bayt bayt güncel) |
| 173 | Watch again | PASS | grup `inceleme` [171][173] "then offers to watch again" |
| 174 | Cost and multiplier | PASS | grup `replay` "the card is up before anything plays; six rows"; social replay'de "28.00 SC" |
| 243 | Replay at 400×225 | NEEDS A HUMAN | grup `inceleme` 400×225 social replay ölçüldü (kaydırma yok); karta gözle bakılmadı |
| 20 mod | Mod sınırı | PASS | 6 mod (`publish/index.json`) |
| Ek | Yalnız statik dosya | PASS | grup `inceleme` [275]; sahne yalnız yerel dosya yükler |
| Ek | Kazançlar kurallarla aynı | PASS | grup `kurulum` "every book ends with finalWin = payoutMultiplier", "math verification passed"; tur/bonus/maks grupları kitap tutarını öder |
| Ek | Konsol hataları | PASS | her grupta "no page error" |

## Kişinin bakacakları
1. **[217]/[213]** semboller, maskot, bonus amblemleri ve kapak: içerik uygunluğu, resimlerde social yasak kelime yok mu.
2. **[253]** Stake'te tavus kuşu / kabare temalı çok benzer oyun var mı.
3. **[193]** 1024×576: açılış, bir spin, Fan Spread, Grand Revue Limelight, alım menüsü.
4. **[194]** gerçek telefon 425×812, `device=mobile`: dokunarak spin, menü, onay, bonus kartı.
5. **[243]** `replay=true&social=true&currency=XSC` 400×225 kartı gözle.
6. Sesler kulakla dinlenmedi (`qa/ses/oyun/ses-denetim.md` yalnız ölçüm).

## Düzeltilmesi gerekenler
Zorunlu: yok.
