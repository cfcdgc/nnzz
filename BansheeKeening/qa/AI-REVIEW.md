# Banshee Keening — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`, 51 madde; 4 Aralık 2026)

**Özet:** 40 PASS (4'ü ayrıca kişi bakışı ister: 193/194/195/107) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 0 N/A.
Oyun **çalıştırıldı**: yerel sahte RGS (`studio-kit/kits/ui-core/tools/mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar),
başsız Edge (cdp kuyruğu, sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`, tam koşu 4 Aralık 17:35: **175/175 geçti**), arayüz ölçümü
`qa/ui-olcum/aw/ozet.txt` (10 boyut). Ek denetim `tools/ai-denetim.js` → `qa/ai/ai.json`, kurallar metni `qa/ai/kurallar.txt`:
geçersiz `rgs_url`, sıfır bakiye, boşluk tuşu, bahis merdiveni, açık tur, 9 para birimi, `lang=zz`, kurallar metni, 400×225 sosyal replay,
1024×576 / 800×450 / 425×812.

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (kit `rgs/launch.js`) |
| 274 | Invalid rgs_url | PASS | geçersiz adres → "CONNECTION PROBLEM Cannot reach the game server. Check your connection and reload the game. RELOAD", RGS çağrısı 0 (ai `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play`, tahta kitabın tahtası, yollar sahnede yanar |
| 275 | No Stake Engine loader | PASS | sayfada "Stake Engine / powered by Stake" yok (ai `loader: false`); yükleyici AsteraWorks açılışı |
| 213 | Title | PASS | "Banshee Keening" (`game/index.html:6`, logo); yasak terim yok (Gates of / Bonanza / Megaways / Xways / &) |
| 217 | Offensive content | NEEDS A HUMAN | yarı gerçekçi banshee (soluk ten, turkuaz göz ışığı, açık ağızlı çığlık), yıkık şapel; kan ve şiddet yok. `qa/SEF-TABAKA.jpg` |
| 253 | Distinct from existing titles | NEEDS A HUMAN | banshee teması nadir; yürüyen hayalet sütun (The Keen) + gül pencere çarpanı. Kapak/logo benzerliğine kişi bakmalı (`store/onizleme-*.jpg`) |
| 242 | Bet parameters from authenticate | PASS | kit: seviyeler `betLevels`, varsayılan `defaultBetLevel`; ai `betLevels` açılış $1.50, en üst $2.00, en alt $1.00; `checks bet`, `para` |
| 187 | Active round restores bet | PASS | ai `activeRound`: açık tur $2.00 ile sürdü (`betAfterResume`), tur kitabıyla oynandı |
| 219 | Currencies | PASS | USD `$1,242.75`, EUR `€…`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,242`, USDT `1,242.75 USDT`, BTC `1,242.757800 BTC` / bahis `1.000000 BTC` (ai `para`; `checks para`) |
| 273 | Sub-cent payouts | PASS | `checks tur`: kazanç `$0.005` tam, bakiye `$999.90` (RGS 999.905) 2 ondalık kesik; `checks sayim` büyük kazanç `$2.901`; BTC kazanç `0.008650 BTC`; yol etiketleri binde birlik tam (`SO.paraMilli`) |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve SPIN → 0 `/wallet/play`, ileti "Balance too low for this bet." (ai `zeroBalance`) |
| 228 | Space bar | PASS | boşluk tuşu 1 tur oynattı, sayfa kaymadı (ai `space`) |
| 227 | No scroll | PASS | `checks boyut`; ai 1024×576, 800×450, 425×812: kaydırma yok, hata 0 |
| 104 | Autoplay confirmation | PASS | kit: autoplay paneli (tur sayısı seç + başlat); `checks otomatik` |
| 31 | High-cost modes | PASS | Omen 3× (aç/kapa), One Scream 100× (aç/kapa), Wake 100×, Storm of Wails 300×, Mystery Omen 300× (aç/kapa): fiyatlı onay kartı, onaydan önce 0 play (`checks alim`, `ante`, `scream`, `mystery`) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`Ses`; sahne köprüsü `SahneOyun.sesKoprusu`; `checks acilis` tek ses motoru); ses düğmesi hepsini keser. Kulakla denenmedi |
| 25 | RTP and max win | PASS | kurallar mod tablosu 6 satır %96,22 (ai `rtpSatir: 6`), "25,000×" metinde 8 kez (`qa/ai/kurallar.txt`); `checks kurallar` her modun RTP'si ve maks. kazancı; `math/report.json` ile aynı |
| 24 | Every payout shown | PASS | Paytable: 9 sembol × 6/5/4/3 makara, yol başı tutar güncel bahisle (`checks kurallar` hücre sayısı); Wild ve BONUS açıklamalı |
| 26 | Win combinations | PASS | "6 reels of 5-6-6-6-6-5 cells, 32,400 ways … 3 or more adjacent reels from the leftmost reel"; Wild, The Keen, Rose Window ayrı paragraflar |
| 27 | Every mode described with cost | PASS | Omen 3×, One Scream 100×, Wake 100×, Storm of Wails 300×, Mystery Omen 300×: özellik metni + mod tablosu = `publish/index.json`; gizli The Last Keen satılmaz, anlatılır |
| 29 | Free games explained | PASS | 3/4/5 BONUS → Wake / Storm of Wails / The Last Keen; spin sayıları, gül pencere, ek spin, Last Keen en az 300× kuralı yazılı |
| 235 | Every control explained | PASS | kit CONTROLS bölümü her düğmeyi simgesiyle anlatır (spin/stop, bet ±, autoplay, turbo, features, skip, settings) |
| 185 | Disclaimer | PASS | Engine metninin bütün maddeleri (ai `disclaimer: 7/7`) |
| 266 | Mystery chances accurate | PASS | kural: "no bonus 25% · Wake 33% · Storm of Wails 34% · The Last Keen 8%" = yayın katman payları (`math/report.json` mystery 0,25 / 0,33 / 0,34 / 0,08); kart/rulet yok, sonuç BONUS sayısıyla |
| 193 | Laptop 1024×576 | PASS + kişi | ai 1024×576'da tur oynadı, kaydırma yok |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 480×270, 800×450; ai 800×450 tur; replay 400×225'te oynadı; kit `kabuk-test popout` |
| 194 | Mobile 425×812 | PASS + kişi | ai `device=mobile` 425×812 tur; ui-olcum 305–390 px genişlikler |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | kurallar ve kartlar İngilizce; anahtar/undefined/NaN yok (ai `anahtar: false`) |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ("BALANCE"), anahtar yok (ai `langZz`) |
| 77 | Social wording | PASS | `Kabuk.sosyalTara()` + `tools/sosyal-tara.js` temiz (`checks social`); sosyal kurallar her metnin `w()` ikizi |
| 78 | SC/GC, no $ | PASS | XSC `1,242.75 SC`, XGC `1,242.75 GC`, "$" yok (ai `para`, `checks social`) |
| 225 | Mode names social | PASS | Base game, Omen, One Scream, Wake, Storm of Wails, Mystery Omen, The Last Keen; yasak kelime yok |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC`: "Base Play 2.00 SC / Feature Multiplier 100× / Total Play Worth 200.00 SC / Final Multiplier 894.35× / Total Win 1,788.70 SC", yasak 0 (ai `replay400`) |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount` (2 SC), `currency=XSC`, `social=true` kartta (ai `replay400`); `checks replay` USD |
| 173 | Watch again | PASS | tur bitince kart yeniden gelir (ai `replay400.again`) |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost, Payout Multiplier, Total Win (sosyal adları 188'de); tutarlar yuvarlanmaz |
| 243 | Replay at 400×225 | PASS | ai `replay400`: oynadı, kaydırma yok, cüzdan 0 |
| — | 20 mod sınırı | PASS | 6 mod (`publish/index.json`) |

Ek: dış kaynak yok (`index.html` yalnız yerel; paket kapısı denetler). Konsol hatası: `checks` her grupta `hataYok()`, ai `errors: []`.

## Kişinin bakacakları
1. [217] Banshee'nin çığlık yüzü ve büyük kazanç anı (`qa/SEF-TABAKA.jpg`).
2. [253] Banshee/hayalet temalı mevcut slotlarla logo/kapak benzerliği (`store/onizleme-*.jpg`).
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken bonus ve büyük kazanç kulakla; sesler kulakla hiç dinlenmedi.
