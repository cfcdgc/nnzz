# Krampus Hamper — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`, 51 madde; 4 Aralık 2026)

**Özet:** 40 PASS (4'ü ayrıca kişi bakışı ister: 193/194/195/107) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 0 N/A.
Oyun **çalıştırıldı**: yerel sahte RGS (`studio-kit/kits/ui-core/tools/mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar),
başsız Edge (`kits/tools/cdp.js`, sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`, tam koşu, 172/172), arayüz ölçümü
`qa/ui-olcum/aw/ozet.txt` (10 boyut, 820 kontrol, 0 hata). Ek denetim `node tools/ai-denetim.js` → `qa/ai/ai.json` (+ `kurallar.txt`, ekran kareleri):
geçersiz `rgs_url`, sıfır bakiye, boşluk tuşu, 9 para birimi, `lang=zz`, kurallar metni, 400×225 sosyal replay, 1024×576 / 800×450 / 425×812.

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (`game/rgs/launch.js`, şemasız host'a https eklenir) |
| 274 | Invalid rgs_url | PASS | geçersiz adres → "CONNECTION PROBLEM Cannot reach the game server. Check your connection and reload the game. RELOAD", RGS çağrısı 0 (ai `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play`, tur sahnede oynar, tahta kitabın tahtası, her kazanç adımı ve tumble sahnede |
| 275 | No Stake Engine loader | PASS | ai `loader: false`; ifade yalnız iki kod yorumunda (`game/engine.js:2`, `game/ui/metin.js:185`); yükleyici AsteraWorks açılışı |
| 213 | Title | PASS | "Krampus Hamper" (`game/index.html:6`, logo); yasak terim yok (Gates of / Bonanza / Megaways / Rush değil) |
| 217 | Offensive content | NEEDS A HUMAN | çizgi film Krampus (boynuz, uzun dil, huş demeti, zincir, çan); kan yok, korku sahnesi yok. `qa/SEF-TABAKA.jpg` maskot kareleri |
| 253 | Distinct from existing titles | NEEDS A HUMAN | Krampus temalı slotlar var; ad "Hamper", hasır sepet tahtası, kapak etiketi çarpanı ve kömür toplama ayrıştırır. Mevcut Krampus slotlarıyla kapak/logo benzerliğine kişi bakmalı |
| 242 | Bet parameters from authenticate | PASS | kit: seviyeler `betLevels`, varsayılan `defaultBetLevel` (ai `betLevels`: açılış $1.50, üst uç $2.00, alt uç $1.00; `checks para` BTC 0,001 seviyeleri) |
| 187 | Active round restores bet | PASS | ai `activeRound`: açık tur kendi tutarıyla ($2.00) sürdü, end-round gönderildi; kit `kabuk-test devam` |
| 219 | Currencies | PASS | USD `$1,237.71`, EUR `€…`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,237`, USDT `1,237.71 USDT`, BTC `1,237.717800 BTC` / bahis `1.000000 BTC` (ai `para`); `checks para` 12.345678 / 0.001000 BTC |
| 273 | Sub-cent payouts | PASS | `checks tur`: kazanç `$0.095` tam; bakiye `$999.99` (RGS 999.995) 2 ondalık kesik; `checks sayim` büyük kazanç `$4.215` sonda tam |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve SPIN → 0 `/wallet/play` (ai `zeroBalance`), ileti "Balance too low for this bet."; alımlarda "BALANCE TOO LOW" (`checks hata`) |
| 228 | Space bar | PASS | boşluk 1 tur oynattı, sayfa kaymadı, varsayılan davranış engelli (ai `space`) |
| 227 | No scroll | PASS | `checks boyut` 390×844, 400×225, 1920×1080, 1280×720; ai 1024×576, 800×450, 425×812: kaydırma yok |
| 104 | Autoplay confirmation | PASS | kit: `bar-auto` panel açar (tur sayısı seç + başlat); `checks otomatik` 3 spin 3 istek |
| 31 | High-cost modes | PASS | Naughty List 3× (aç/kapa), One Lash 100×, Krampusnacht 100×, Black Sleigh 300×, Mystery Hamper 300×: hepsi fiyatlı onay kartı, onaydan önce 0 play (`checks alim`, `ante`, `lash`, `mystery`) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`checks acilis` "one engine for shell and stage"); ses düğmesi hepsini keser. Kulakla denenmedi |
| 25 | RTP and max win | PASS | kurallar mod tablosu 6 satır: her biri 96.22% ve 25,000× (ai `kurallar` rtpSatir 6; `qa/ai/kurallar.txt` 25,000× 8 kez); `math/report.json` ile aynı |
| 24 | Every payout shown | PASS | Symbol Wins: 10 sembol × 8 küme boyu tutarları bahse göre (`checks social`: 10 sembol, 80 satır); çan, kömür ve sepet açıklamalı |
| 26 | Win combinations | PASS | "5 or more of the same symbol touching horizontally or vertically form a cluster", tumble, The Hamper toplama kuralı (kömürler × sepet etiketleri) = `engine.js` |
| 27 | Every mode described with cost | PASS | Naughty List 3×, One Lash 100×, Krampusnacht 100×, Black Sleigh 300×, Mystery Hamper 300×: özellik metni + mod tablosu = `publish/index.json` |
| 29 | Free games explained | PASS | 3/4/5+ çan → Krampusnacht / Black Sleigh / The Long Night; spin sayıları, kapak etiketinin her toplamada +1 büyümesi, bonusta 3+ çan +5 spin, The Long Night en az 300× yazılı |
| 235 | Every control explained | PASS | kit Controls bölümü 8 düğme (spin/stop, bet ±, autoplay, turbo, features, skip, menu, sound) simgesiyle (`qa/ai/kurallar.txt` 261–277) |
| 185 | Disclaimer | PASS | Engine metninin bütün maddeleri (ai `kurallar` disclaimer 7/7) |
| 266 | Mystery chances accurate | PASS | kural: "no bonus 25% · Krampusnacht 33% · Black Sleigh 34% · The Long Night 8%" = yayın katman payları (`math/report.json` mystery: 0,25 / 0,33 / 0,34 / 0,08) |
| 193 | Laptop 1024×576 | PASS + kişi | ai 1024×576'da tur oynadı, kaydırma yok, hata 0 |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 480×270, 800×450 0 hata; ai 800×450 tur; replay 400×225'te oynadı; kit `kabuk-test popout` 112/112 |
| 194 | Mobile 425×812 | PASS + kişi | ai `device=mobile` 425×812 tur; ui-olcum 305–390 px genişlikler 0 hata |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | `lang=en` kurallar ve kartlar okundu; anahtar/undefined/NaN yok (ai `kurallar` anahtar false); `checks acilis` uyarı 0 |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ("BALANCE"), anahtar yok (ai `langZz`) |
| 77 | Social wording | PASS | `Kabuk.sosyalTara()` temiz (`checks social`, 1743 metin + gizli DOM); sosyal Game Info normal ile bölüm bölüm aynı (6 bölüm, 10 sembol, 80 satır); oyunun 83 kendi metni temiz |
| 78 | SC/GC, no $ | PASS | XSC `1,237.71 SC`, XGC `1,237.71 GC`, "$" 0 (ai `para`, `checks social`) |
| 225 | Mode names social | PASS | Naughty List, One Lash, Krampusnacht, Black Sleigh, Mystery Hamper, The Long Night; One Lash etiketi `1 SPIN` (`checks social` "Naughty List first") |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC`: "Base Play 2.00 SC / Feature Multiplier 100× / Total Play Worth 200.00 SC / Final Multiplier 26.6× / Total Win 53.20 SC", yasak 0 (ai `replay400`) |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, altı satır, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount` (2 SC), `currency=XSC`, `social=true` kartta (ai `replay400`); `checks replay` USD |
| 173 | Watch again | PASS | tur bitince kart yeniden "REPLAY" gösterir (ai `replay400` `again`) |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost, Payout Multiplier, Total Win (sosyal adları 188'de); tutarlar yuvarlanmaz |
| 243 | Replay at 400×225 | PASS | ai `replay400`: oynadı, kaydırma yok (`qa/ai/replay-400x225.jpg`) |
| — | 20 mod sınırı | PASS | 6 mod (`publish/index.json`) |

Ek: dış kaynak yok (`index.html` yalnız yerel; harici adresler yalnız `pixi.min.js` içindeki dizgelerde, çağrılmaz; paket kapısı denetler).
Konsol hatası: `checks` her grupta 0, ai `errors: []`.

## Kişinin bakacakları
1. [217] Krampus'un ifadesi, dili ve huş demeti (`qa/SEF-TABAKA.jpg` maskot kareleri, büyük kazanç karesi).
2. [253] Krampus temalı mevcut slotlarla logo/kapak benzerliği (`store/onizleme-*.jpg`).
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken bonus ve büyük kazanç kulakla; sesler kulakla hiç dinlenmedi.
