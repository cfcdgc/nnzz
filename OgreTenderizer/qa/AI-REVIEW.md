# Ogre Tenderizer — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`, 51 madde; 4 Aralık 2026)

**Özet:** 40 PASS (4'ü ayrıca kişi bakışı ister: 193/194/195/107) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 0 N/A.
Oyun **çalıştırıldı**: yerel sahte RGS (kitin `mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar), başsız Edge (`kits/tools/cdp.js`,
sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`, tam koşu), arayüz ölçümü `qa/ui-olcum/aw/ozet.txt` (10 boyut, 820 kontrol,
0 hata), ek denetim `node tools/ai-denetim.js` (`qa/ai/ai.json`, kurallar metni `qa/ai/kurallar.txt`), kitin `kabuk-test popout` grubu (112/112,
`qa/kabuk/ozet-aw-popout.txt`).

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (`game/rgs/launch.js`) |
| 274 | Invalid rgs_url | PASS | geçersiz adres → "CONNECTION PROBLEM Cannot reach the game server. Check your connection and reload the game. RELOAD", RGS çağrısı 0 (ai `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play`, tur sahnede oynar, tahta kitabın tahtası, terazi seviyesi kitabın seviyesi |
| 275 | No Stake Engine loader | PASS | yükleyici AsteraWorks açılışı; ai `loader: false` |
| 213 | Title | PASS | "Ogre Tenderizer" (`game/index.html:6`, logo); yasak terim yok |
| 217 | Offensive content | NEEDS A HUMAN | kasap ogre (kâğıt kep, diş, kürk), satır ve etler; kan yok, satır hücreye saplanır. `qa/SEF-TABAKA.jpg`, `qa/eklem/eklem-tabaka.jpg` |
| 253 | Distinct from existing titles | NEEDS A HUMAN | kasap/et temalı slotlar var; ayrışan: ogre'nin raydan sarkması, Weigh-In terazisi, satır wild. Kapak/logo benzerliğine kişi bakmalı |
| 242 | Bet parameters from authenticate | PASS | kısa merdivenle açılış $1.50, uçlar $1.00 / $2.00 (ai `betLevels`); `checks bet`, `para` |
| 187 | Active round restores bet | PASS | açık turla açılış: bahis $2.00 (turun tutarı), tur oynatıldı (ai `activeRound`) |
| 219 | Currencies | PASS | USD `$1,237.56`, EUR `€…`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,237`, USDT `1,237.56 USDT`, BTC `1,237.567800 BTC` / `1.000000 BTC` (ai `para`); `checks para` 12.345678 / 0.001000 BTC |
| 273 | Sub-cent payouts | PASS | `checks tur`: kazanç `$0.105` tam, bakiye `$1,000.00` (RGS 1000.005) 2 ondalık kesik; `checks sayim` büyük kazanç `$3.685` |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda end-round 0 |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve SPIN → 0 `/wallet/play`, ileti "Balance too low for this bet." (ai `zeroBalance`) |
| 228 | Space bar | PASS | boşluk 1 tur oynattı, sayfa kaymadı (ai `space`) |
| 227 | No scroll | PASS | `checks boyut`; ai 1024×576, 800×450, 425×812 kaydırma yok |
| 104 | Autoplay confirmation | PASS | kit paneli (sayı seç + başlat); `checks otomatik` |
| 31 | High-cost modes | PASS | Fresh Cuts 3× (aç/kapa), One Chop 100×, Market Day 100×, Butcher's Dozen 300×, Mystery Cut 300×: fiyatlı onay kartı, onaydan önce 0 play (`checks alim`, `ante`, `chop`, `mystery`) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`Ses`; sahne `Sahne.sfx`, kabuk `Kabuk.ses`; `checks kurulum`); ses düğmesi hepsini keser. Kulakla dinlenmedi |
| 25 | RTP and max win | PASS | kurallar mod tablosu: 6 satır %96.22 ve 25,000× (`qa/ai/kurallar.txt`); `math/report.json` ile aynı |
| 24 | Every payout shown | PASS | Symbol Wins 9 sembol × 3/4/5/6, bahse göre tutar (`checks kurallar`); WILD ve BONUS açıklamalı |
| 26 | Win combinations | PASS | "6 reels and 5 rows with 30 fixed lines … 3 or more" + 30 hat resmi; Banquet 6×6, 40 hat resmi |
| 27 | Every mode described with cost | PASS | özellik metni + mod tablosu = `publish/index.json` (1/3/100/100/300/300) |
| 29 | Free games explained | PASS | 3/4/5+ BONUS → Market Day / Butcher's Dozen / Ogre's Banquet; Weigh-In seviyesi başına +3 spin, Banquet tabanı yazılı |
| 235 | Every control explained | PASS | kit Controls bölümü 8 düğme, simge + açıklama (`kurallar.txt` 178-192; "Menu"/"Skip" kelimesi değil simgesi) |
| 185 | Disclaimer | PASS | Engine metninin bütün maddeleri (ai `disclaimer` 7/7) |
| 266 | Mystery chances accurate | PASS | kural: no bonus 25% · Market Day 33% · Butcher's Dozen 34% · Ogre's Banquet 8% = `report.json` mystery katmanları 0,25/0,33/0,34/0,08 |
| 193 | Laptop 1024×576 | PASS + kişi | ai 1024×576 tur, kaydırma yok, hata 0 |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 480×270, 800×450 0 hata; kabuk-test `popout` 112/112 (400×225 ve 640×360: buy, confirm, settings, rules) |
| 194 | Mobile 425×812 | PASS + kişi | ai 425×812 tur; ui-olcum 305–390 px 0 hata |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | kurallar ve kartlar İngilizce; anahtar/undefined/NaN yok (ai `anahtar: false`) |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ("BALANCE"), anahtar yok (ai `langZz`) |
| 77 | Social wording | PASS | `checks social`: oyun metni 83 + ekran metni 6.407 (görünür 1.738) → yasak 0 (`qa/checks/sosyal-tarama.json`); sosyal Game Info normal ile bölüm bölüm aynı |
| 78 | SC/GC, no $ | PASS | XSC `1,237.56 SC`, XGC `… GC`, "$" 0 (ai `para`, `checks social`) |
| 225 | Mode names social | PASS | Base game, Fresh Cuts, One Chop, Market Day, Butcher's Dozen, Mystery Cut, Ogre's Banquet (`checks social` "Fresh Cuts first") |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC`: "Base Play 2.00 SC / Feature Multiplier 100× / Total Play Worth 200.00 SC / Final Multiplier 21× / Total Win 42.00 SC", yasak 0 (ai `replay400`) |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount`, `currency=XSC`, `social=true` kartta (ai `replay400`) |
| 173 | Watch again | PASS | tur bitince kart yeniden gelir (ai `replay400.again`) |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost, Payout Multiplier, Total Win; tutarlar yuvarlanmaz |
| 243 | Replay at 400×225 | PASS | ai `replay400`: oynadı, kaydırma yok |
| — | 20 mod sınırı | PASS | 6 mod (`publish/index.json`) |

Ek: dış kaynak yok (`index.html` yalnız yerel; paket kapısı denetler). Konsol hatası: `checks` her grupta 0.

## Kişinin bakacakları
1. [217] Ogre'nin ifadesi ve satır vuruşu (`qa/SEF-TABAKA.jpg`).
2. [253] Kasap temalı mevcut slotlarla logo/kapak benzerliği (`store/onizleme-*.jpg`).
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken bonus ve büyük kazanç kulakla; sesler kulakla hiç dinlenmedi.
