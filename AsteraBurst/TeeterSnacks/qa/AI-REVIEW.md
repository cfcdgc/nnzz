# Teeter Snacks — Engine AI review öz denetimi (studio.engine.io/docs-content/prompt.md, 4 Aralık 2026)

**Özet:** 42 PASS (3'ü ayrıca kişi bakışı ister: 193/194/195) · **0 FAIL** · 0 AT RISK · 2 NEEDS A HUMAN · 2 N/A.
Denetimde bulunup düzeltilen: [77] sosyal kurallarda "Each coin costs…" cümlesi (sosyal ikizi yazıldı); [274] testin yanlış okuması
(kitin hata kartı sayfanın 200. karakterinden sonra geliyordu); sahne sayısının kitap sırasını bozması (chips5, [24]/kazanç tutarlılığı);
slam/büyük kazançta `removeChild` sayfa hatası. Oyun **çalıştırıldı**: yerel sahte RGS (`tools/mock-rgs.js` kitabı; kitaplar
`engine.js`'ten = yayın dosyalarıyla aynı), başsız Edge (`kits/tools/cdp.js`). Kanıtlar: davranış testleri `qa/checks/checks.json`
(`node tools/checks.js`, 139 kontrol, 0 hata), öz denetim betiği `tools/ai-denetim.js --gpu` → `qa/ai/ai.json`, gerçek oyunda hap
ölçümü `tools/ui-olcum.js` → `qa/ui-olcum/burst-ab/ozet.txt` (13 boyut × 8 durum, 104 kontrol, 0 hata), ses çakışması `qa/ses/cakisma.json`.

## Önce başarısızlar
FAIL ve AT RISK yok. [31] önce AT RISK'ti (3/5 COINS onaysız fiyat değiştiriyordu); şefin kararıyla düzeltildi: 1 jetondan 3 ya da 5'e
ilk geçişte kitin onay kartı yeni tur fiyatıyla açılır, Cancel 1 jetonda bırakır; onaydan sonra 1'e dönülene kadar yeniden sormaz.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten ($1,000.00 / $1.00); adres yalnız `rgs_url` (`game/rgs/launch.js`) |
| 274 | Invalid rgs_url | PASS | `checks rgs`: `rgs_url=example.com` → kitin hata kartı, oyun başlamaz |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play` `{ sessionID, amount, mode }`, tur sahnede oynar |
| 275 | No Stake Engine loader | PASS | `ai.json loader:false` (sayfada "stake engine / powered by stake" yok); açılış kitin AsteraBurst yükleyicisi |
| 213 | Title | PASS | "Teeter Snacks" (`game/index.html:6`, logo); yasak terim yok (Gates of, Bonanza, Megaways…) |
| 217 | Offensive content | NEEDS A HUMAN | gece vardiyasındaki tezgâhtar kız otomata tekme atıyor; kan/şiddet yok, kıyafet kapalı (bol kot ceket). `qa/kanit/maskot.jpg` |
| 253 | Distinct from existing titles | NEEDS A HUMAN | otomat + sarmal + "düşer mi takılır mı" + tekme; Burst katalogunda benzeri aranmalı |
| 242 | Bet parameters from authenticate | PASS | `checks rgs #242`: seviyeler [1, 1.5, 2], varsayılan 1.5 ile açıldı, iki uçta durdu |
| 187 | Active round restores bet | PASS | `checks rgs #187`: açık tur kendi bahsiyle ($2.00) sürdü, bir kez kapandı, ödendi |
| 219 | Currencies | PASS | `ai.json para`: USD `$1,239.51`, EUR `€…`, CAD `CA$…`, JPY `¥1,239`/`¥1`, USDT `1,239.51 USDT`, BTC `1,239.517800 BTC`, XSC `… SC`, XGC `… GC` |
| 273 | Sub-cent payouts | PASS | `checks tur`: kazanç `$0.005` tam; bakiye ve bahis 2 ondalık kesik (`$999.99`) |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıpta 0 end-round, kazançta 1 |
| 222 | Insufficient balance | PASS | `checks rgs #222`: bakiye 0,5 → play isteği yok, uyarı görünür |
| 228 | Space bar | PASS | `checks rgs #228`: boşluk bir tur oynattı |
| 227 | No scroll | PASS | `checks boyut` 6 boyut + `ai.json boyut` 1024×576, 425×812: kaydırma yok |
| 104 | Autoplay confirmation | PASS | `checks rgs #104`: AUTO bir seçim paneli açar, tek basış oynatmaz; `checks otomatik` 3 tur 3 istek |
| 31 | High-cost modes | PASS (düzeltildi) | 3/5 COINS: ilk geçişte onay kartı ($3.00 / $5.00 tur başına), Cancel 1 jetonda bırakır, onaydan sonra 1'e dönene kadar sormaz (`checks secim` [31] satırları); Shake 60× onay kartıyla (`checks alim`) |
| 107 | Sound off | PASS | bütün sesler tek motordan (`checks acilis`: kabuk ve sahne aynı `Ses`; marka ve oyun paketi yüklü); ses düğmesi kitin |
| 25 | RTP and max win | PASS | `ai.json kurallar`: 15 RTP satırı (13 mod + metin), 15 kez "5,000×"; sayılar `math/report.json`'dan (`checks kurallar`) |
| 24 | Every payout shown | PASS | kurallar: dört rafın etiketleri (×0.2–×50), STUCK/DROP/KICK/DUMP/GOLDEN TICKET ödemeleri, NIGHT SHIFT ×1.000–×5.000 olasılıklarıyla |
| 26 | Win combinations | PASS | "What a coin can do": her jeton tam olarak bir sonuç; tur, jetonların düşürdüklerinin toplamını öder |
| 27 | Every mode described with cost | PASS | 1/3/5 COINS = 1/3/5 × bet, Shake The Machine 60× (`game/oyun.js` kurallar, `checks kurallar`) |
| 29 | Free games explained | PASS (özel tur) | Shake The Machine: 20 ön paket aynı anda sallanır, her biri %26 düşer, bir sarmal her zaman boşalır, NIGHT SHIFT kutusu 4.000'de 1 düşer |
| 235 | Every control explained | PASS | kitin Controls bölümü + "Controls of this game" (raf kartı, COINS, VEND, boşluk, SHAKE el ilanı, sayı, BEST); `ai.json kontrollerEksik: []` |
| 185 | Disclaimer | PASS | `ai.json disclaimer 7/7` (kitin `rules.disc`) |
| 266 | Chances accurate | PASS | gösterilen olasılıklar (jeton başına stuck/drop/kick/dump/ticket, NIGHT SHIFT 1/…, Shake ortancası) `engine.js` ve `report.json`'dan kodla; Mystery yok |
| 193 | Laptop 1024×576 | PASS + NEEDS A HUMAN | `ai.json boyut 1024x576`: bir tur oynadı, kaydırma yok, hata 0; hap ölçümü 1024×576 temiz |
| 195 | Popout S/L | PASS + NEEDS A HUMAN | hap ölçümü 400×225, 480×270, 640×360 0 hata; replay 400×225'te oynadı (`ai.json replay400`) |
| 194 | Mobile 425×812 | PASS + NEEDS A HUMAN | `ai.json boyut 425x812` + hap ölçümü 305–390 px; dolap bandın üstünde (`checks boyut 390x844`) |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | oyun metinleri İngilizce; `checks acilis` kabuk uyarısı 0 |
| 240 | Invalid language | PASS | `checks rgs #240`: `lang=zz` → İngilizce, anahtar/yer tutucu yok |
| 77 | Social wording | PASS (düzeltildi) | `checks social`: `Kabuk.sosyalTara()` temiz, sosyal kurallarda buy/bet/cost/purchase yok; önce "costs" vardı (FAIL) → sosyal ikiz |
| 78 | SC/GC, no $ | PASS | `ai.json para` XSC/XGC `dollar:false`; `checks social` XGC'de `$` yok |
| 225 | Mode names social | PASS | Gold Row/Candy/Soda/Chips · n coins, Shake The Machine; kimlikler `goldrow1…chips5`, `shake` |
| 188 | Replay no restricted words | PASS | `ai.json replay400`: `social=true&currency=XSC` Shake replay kartı "Base Play / Feature Multiplier / Total Play Worth / Final Multiplier", yasak 0, `$` yok, cüzdan çağrısı 0 |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, START, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount`, `currency`, `lang` kartta (2.00 USD; 2.00 SC) |
| 173 | Watch again | PASS | bitince "PLAY AGAIN" (`ai.json replay400.again`) |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Bet, Cost ×60, Real cost 120.00, Payout ×251, Win 502.00 (yuvarlanmadan) |
| 243 | Replay at 400×225 | PASS | `ai.json replay400`: oynadı, kaydırma yok |
| — | No external hosts | PASS | `index.html` yalnız yerel dosyalar (paket kapısı denetler) |
| — | Wins match | PASS | `checks olaylar/alim/maks/buyuk`: sahnenin toplamı = kitap = bar = RGS |
| — | No console errors | PASS | her checks grubunda `hataYok()`; `ai.json errors: []` |
| Mystery | — | N/A | Mystery modu yok (13 mod `publish/index.json`) |
| Free spins | — | N/A | bedava tur yok; özel tur tek turdur |

## Kişinin bakması gerekenler
- [217] tekme atan kız ve [253] konsept benzerliği: `qa/SEF-TABAKA.jpg`.
- [193–195] gerçek dizüstü, telefon ve popout: Studio oynatıcısında bir tur.
- Kare hızı (`ai.json`, başsız Edge, GPU açık): boşta ortalama 134 kare/sn (p95 16,9 ms), 20× DUMP turunda 159 kare/sn (p95 9,6 ms). Görünür pencerede ölçülmedi.

## Sonraki adım
Paket `release/v1.0.0/`; Studio'ya yükleme ve incelemeye gönderme sahibin kararı (`YUKLEME-TR.md`).
