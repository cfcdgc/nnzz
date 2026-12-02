# Octopus Underhand — Engine AI review öz denetimi (2 Aralık 2026, birleştirme ajanı)

**Oyun:** Octopus Underhand (BunsGame, BG30), `BunsGame/oyun10`, ön yüz 0.1.0 (`game/oyun.js:14`), ui-core 0.3.0 + buns görünüm 3.2.2 (`game/ui/SURUM.json`).
**İstem:** yerel kopya `orkestra/burst/ai-review/prompt.md` (41 numaralı kılavuz + "Also worth checking").
**Kod:** `game/index.html`, `game/oyun.js`, `game/sahne-oyun.js`, kit `game/ui/{kabuk,arayuz,metin}.js`, `game/rgs/{launch,client,money}.js`, `game/ses/ses.js`;
`engine.js` = `game/engine.js` (SHA-256 aynı, `checks kurulum`). Matematik: `publish/index.json`, `publish/lookUpTable_*_0.csv`, `math/report.json`.
**Yöntem:** oyun **çalıştırıldı**: `node tools/checks.js` tam koşu **151 kontrol, 0 FAIL** (`qa/checks/checks.json`, 2 Ara 05:19), `node tools/ui-olcum.js buns`
**820 / 0** (10 boyut), yayın tabloları ayrıca düğümde yeniden hesaplandı (RTP, maks., Mystery katman payları, satır sırası). Kit dosyaları
**Genie Loophole (`oyun9`) ile bayt bayt aynı** (SHA-256 karşılaştırıldı), kit satır numaraları onunla aynı.

## Özet
**38 PASS · 0 FAIL · 0 AT RISK · 3 NEEDS A HUMAN · 0 N/A** (41 kılavuz). Ek maddeler: 20 mod sınırı PASS, yalnız statik dosya PASS,
kazançlar kurallarla aynı PASS, konsol hatası PASS (her grupta "no page error").

Bu denetimde düzeltilen tek şey: kurallar Mystery Deck için "iki zar görününce kalan makaralar yavaşlar" diyor, ama en hızlı modda (süper turbo)
beklenti kapalıydı. Artık Mystery satın alma spininde beklenti her hızda açık (`sahne-oyun.js` `reveal`, `st.sayim`); checks yeniden koşuldu.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `rgs/client.js:111-116` `/wallet/authenticate` `{ sessionID }`, adres yalnız `rgs_url`'den (`rgs/launch.js:17-28`); `checks inceleme` statik dosya taraması dış host 0 |
| 274 | Invalid rgs_url | PASS | `checks inceleme [274]`: `rgs_url=example.com` → açık hata ("Connection problem"), hiçbir şey oynanmadı, gerçek RGS'e çağrı yok |
| 183 | Bet sends play | PASS | `checks tur`: kayıp spinde 1 play / 0 end-round; kazançta 1 end-round, bakiye = RGS. Motorun 10 olay türünün hepsinin sahnede işleyicisi var (`sahne-oyun.js` `OLAY`: reveal, sleeve, win, fsTrigger, fsSpin, retrigger, floor, wincap, fsEnd, finalWin = `math/OLAYLAR.md`) |
| 275 | No Stake Engine loader | PASS | `checks inceleme [275]`: `{"dis":[],"loader":[]}`; açılış BunsGame'in kendi açılışı |
| 213 | Title | PASS | "Octopus Underhand" (`index.html` title, `oyun.js:14`, logo `assets/art/logo/logo.webp`); Megaways / Gates of / Bonanza / Rush / Olympus / RTP gibi yasak kalıp yok |
| 217 | Offensive content | NEEDS A HUMAN | Tema: nehir gemisi kumarhanesi, hileci ahtapot krupiye. Sembollerde **gümüş derringer (tabanca)**, maskotta **puro** ve duman var; kan/şiddet yok. Görsel uygunluk kişi kararı (liste 1) |
| 253 | Distinct from existing titles | NEEDS A HUMAN | 7×5, 25 hat, "yen hilesi" as wild çarpanları + 3 bonus; ahtapot/kumarbaz temalı başka slotlarla karşılaştırılmalı (liste 2) |
| 242 | Bet parameters from authenticate | PASS | `checks inceleme [242]`: `defaultBetLevel` ile açılıyor, iki uçta duruyor, yalnız listedeki seviyeler gönderiliyor (`["$1.50","$2.00","$1.00",[1000000]]`) |
| 187 | Active round restores bet | PASS | Kit: `kabuk.js:969-973` `round.active` → bahis `round.amount`, tur oynatılır, end-round `kabuk.js:589`. Bu oyunda ayrı koşu yok; aynı kit oyun9/oyun11 kanıtı |
| 219 | Currencies | PASS | `checks inceleme [219]`: USD `$1,000.00`, EUR `€`, CAD `CA$`, MXN `MX$`, JPY `¥1,000` (0 ondalık), USDT `1,000.00 USDT`, BTC `1,000.000000 BTC`, XSC `SC`, XGC `GC` — bakiye, bahis, kazanç |
| 273 | Sub-cent payouts | PASS | `checks tur`: kuruş altı kazanç `$0.025` tam; bakiye 2 ondalık kesilir (`$999.92`, RGS 999.925) |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp spin `[1 play, 0 end-round]` |
| 222 | Insufficient balance | PASS | `checks inceleme [222]`: bakiye 0 → SPIN ve Riverboat Night için `/wallet/play` gitmiyor, oyuncuya söyleniyor |
| 228 | Space bar | PASS | `checks inceleme [228]`: boşluk tek tur oynatıyor |
| 227 | No scroll | PASS | `index.html:8-9` `overflow:hidden`, `#wrap position:fixed`; `checks boyut` 4 boyutta "nothing scrolls" |
| 104 | Autoplay confirmation | PASS | `checks inceleme [104]`: AUTO tek basışta yalnız paneli açar, hiçbir şey oynamaz; `checks otomatik` 3 spin → 3 play |
| 31 | High-cost modes | PASS | `cost > 2`: Ace Up 100× (aç-kapa), Riverboat Night 32×, All Eight Arms 145×, Mystery Deck 175× (aç-kapa) (`publish/index.json`). `checks alim`: alımdan önce onay (`$32.00`, 0 play); aç-kapalar ilk açılışta onaylı. Marked Cards 2× sınırın altında |
| 107 | Sound off | PASS | Bütün sesler tek motordan: sahne `Sahne.sfx` → `SO.sesSuz` → `Ses`, kabuk `Kabuk.ses` → `Ses` (`oyun.js:137-140`), müzik/ortam `oyun.js:93`; ses ayarı `Ses.sessiz` (`oyun.js:104`). Oyunda doğrudan `Audio`/`AudioContext` yok |
| 25 | RTP and max win | PASS | `checks inceleme [25]`: kurallar her modun RTP'sini (report.json) ve 5,000× maks. kazancı yazıyor. Tablolardan yeniden hesap: base, ante, aceup, river, arms **%96,6900**, mystery **%96,6899** (ekranda 96.69%), her modda en büyük ödeme **5000×** |
| 24 | Every payout shown | PASS | `checks kurallar`: ödeme tablosu 9 sembol × 3–7'li = 45 hücre, bahse göre tutar; değerler `E.T.pay` (`oyun.js:110-111`). WILD ve BONUS'un ödemediği yazılı (`oyun.js:123-124`) |
| 26 | Win combinations | PASS | `oyun.js:116-119`: 7×5, 25 sabit hat, soldan 3+; as yalnız 2–6. makarada (motor `aceCols` = makara 2–6), hattaki asların **çarpımı**, as ödemesi yok, maks. kazançta tur biter. "Ace Up: 25 hattın hepsi kazanır" motorla doğrulandı (3.000 aceup turunda 25/25). Üst sınır cümlesi yok ("up to 3 aces" base kuralıyla aynı) |
| 27 | Every mode described with cost | PASS | `checks inceleme [27]`: her modun maliyeti kurallarda (index.json); 6 mod menüde + "Modes" tablosunda, açıklamaları `oyun.js:37-41,122-131`. Gizli Stacked Deck satılmaz, kurallarda anlatılır |
| 29 | Free games explained | PASS | `oyun.js:124-127`: 3/4/5+ zar → Riverboat Night (10) / All Eight Arms (8) / Stacked Deck (10); her bonusta 3+ zar +3 spin, en çok 20 (`E.T.add`, `E.T.maxSpins` — metin motordan); Stacked Deck 175× taban (`checks taban`: eksik tur sonunda tamamlanır ve gösterilir) |
| 235 | Every control explained | PASS | Kitin "Controls" bölümü barın bütün düğmeleri (`checks social`: normal ve social 6 bölüm); oyuna özel düğme yok, maskota dokunmak yalnız süs tepkisi |
| 185 | Disclaimer | PASS | `metin.js:52` `rules.disc` "General" bölümünde, social'da da (`checks social`: 6 bölüm iki modda aynı) |
| 266 | Chances accurate | PASS | `checks inceleme [266]`: kurallardaki Mystery payları 50 / 35 / 15 = yayın tablosu katman payları (**%50,0000 / %35,0000 / %14,9999**). "Riverboat Night starts about 10 times as often" = report.json base 1/420,08 ÷ ante 1/43,25 = 9,7 |
| 193 | Laptop 1024×576 | PASS | `ui-olcum` 1024×576 temiz; `olcum-fps` tahta+çerçeve %80,7, çerçeve alt 479 / bar üst 482 (bara girmez) |
| 195 | Popout S/L | PASS | `ui-olcum` 400×225, 480×270, 800×450 temiz (menü, onay, otomatik, bahis, kurallar); `checks boyut` 400×225 kaydırma yok |
| 194 | Mobile 425×812 | NEEDS A HUMAN | `ui-olcum` 360×640, 375×667, 390×844 dikey temiz, `checks boyut` 390×844; gerçek telefonda dokunarak denenmedi (liste 3) |
| 223 | Double-tap zoom | PASS | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | Bütün oyun metinleri İngilizce; `checks inceleme [240]` ekranında `undefined`/`NaN`/`{…}` yok |
| 240 | Invalid language | PASS | `checks inceleme [240]`: `lang=zz` İngilizce açılıyor, ham anahtar yok |
| 77 | Social wording | PASS | `checks social`: `Kabuk.sosyalTara()` **0 bulgu** (dom 16, ekran 501, sözlük 183, oyun 62 metin); her oyuncu metninin elle yazılmış social ikizi var (`oyun.js:32`, `:109` `S(…)`); "Cash Roll" social'da "Banknote Roll". Resimlerdeki yazılar (BONUS, WILD, logo) okunmadı (liste 4) |
| 78 | SC/GC, no $ | PASS | `checks social`: XGC'de "$" yok; `checks inceleme [219]` XSC `1,000.00 SC`, XGC `1,000.00 GC` |
| 225 | Mode names social | PASS | Base game, Marked Cards, Ace Up, Riverboat Night, All Eight Arms, Mystery Deck, Stacked Deck; kimlikler `base, ante, aceup, river, arms, mystery` (`publish/index.json`); `checks social` tarama 0 |
| 188 | Replay no restricted words | PASS | `checks inceleme [188][174][243]`: social replay 400×225 "Base Play 1.00 SC · Feature Multiplier 32× · Total Play Worth 32.00 SC · Final Multiplier 11.45× · Total Win 11.45 SC", yasak kelime 0, "$" yok |
| 171 | Replay loads and plays | PASS | `checks inceleme [171][173]` + `checks replay`: kart önce, Riverboat Night turu (id 1) sahnede oynuyor, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | Kit: `amount`, `currency`, `lang` (`kabuk.js:300`, `launch.js:36`); `checks inceleme` replay `currency=XSC&amount` ile 32.00 SC gösterdi |
| 173 | Watch again | PASS | `checks inceleme [171][173]`: bitince yeniden izleme sunuluyor |
| 174 | Cost and multiplier | PASS | `checks replay`: altı satır baştan (mode, bet, cost, real, pm, win); tutarlar yuvarlanmadan |
| 243 | Replay at 400×225 | PASS | `checks inceleme [243]`: 400×225 social replay, kaydırma yok |
| 20 mod | Mod sınırı | PASS | 6 mod (`publish/index.json`); her tablo id sırasında (yeniden hesapta `ordered: true`) |
| Ek | Yalnız statik dosya | PASS | `checks inceleme [275]` dış kaynak 0; PixiJS `sahne/lib/`, fontlar `ui/gorunum/fonts/` |
| Ek | Kazançlar kurallarla aynı | PASS | Sahne tutarı kitaptan: `checks tur`/`alim`/`skip`/`buyuk`/`maks`/`mystery` bakiye ve kart tutarı = RGS; `math/verify.js` geçti (`checks kurulum`) |
| Ek | Konsol hataları | PASS | `checks` her grupta "no page error: 0 errors"; sahne kırılırsa tur yine RGS'te kapanıp ödeniyor (`checks hata`) |

## Kişinin bakacakları
1. **[217]** semboller (gümüş derringer), maskotun purosu ve dumanı, bonus resimleri: platform için uygun mu.
2. **[253]** Stake'te ahtapot krupiye / "underhand" temalı ya da "hatta as kaydıran çarpan wild" mekanikli çok benzer oyun var mı.
3. **[194]** gerçek telefon 425×812, `device=mobile`: dokunarak spin, menü, onay, Mystery spini, bonus kartı; dikeyde maskot ve avize tahtayı örtmüyor.
4. **[77]** resimlerdeki yazılar (BONUS zarı, WILD kartı, logo, bonus amblemleri) social yasak kelime taşımıyor.
5. **[107]** sesi kapatıp bonus geçişi, bonus müziği, büyük kazanç ve Mystery gerilim sesini kulakla dinle (kodda bütün yollar tek motordan geçiyor).

## Düzeltilmesi gerekenler
Zorunlu yok. Bu denetimde yapılan tek düzeltme yukarıda (Mystery beklentisi her hızda); sonrasında tam checks 151/0.
