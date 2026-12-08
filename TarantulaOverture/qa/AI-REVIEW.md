# Tarantula Overture — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`, 51 madde; 4 Aralık 2026)

**Özet:** 40 PASS (4'ü ayrıca kişi bakışı ister: 193/194/195/107) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 0 N/A.
Oyun **çalıştırıldı**: yerel sahte RGS (`studio-kit/kits/ui-core/tools/mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar),
başsız Edge (`kits/tools/cdp.js`, sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`, tam koşu, 126 kontrol, 0 FAIL), arayüz ölçümü
`qa/ui-olcum/aw/ozet.txt` (820 ölçü, 10 boyut, 0 hata). Ek denetim `node tools/ai-denetim.js` → `qa/ai/ai.json` (+ `kurallar.txt`, ekran kareleri):
geçersiz `rgs_url`, sıfır bakiye, boşluk tuşu, kısa bahis listesi, açık tur, 9 para birimi, `lang=zz`, kurallar metni, 400×225 sosyal replay,
1024×576 / 800×450 / 425×812.

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (`game/rgs/launch.js:15-22`, şemasız host'a https eklenir) |
| 274 | Invalid rgs_url | PASS | geçersiz adres → "CONNECTION PROBLEM Cannot reach the game server. Check your connection and reload the game. RELOAD", RGS çağrısı 0 (ai `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play`, tur sahnede oynar, tahta kitabın tahtası, ipek yollar ve damlalar kitaptan |
| 275 | No Stake Engine loader | PASS | ai `loader: false`; ifade yalnız iki kod yorumunda (`game/engine.js:2`, `game/ui/metin.js:185`); yükleyici AsteraWorks açılışı |
| 213 | Title | PASS | "Tarantula Overture" (`game/index.html:6`, logo); yasak terim yok (Gates of / Bonanza / Megaways / Rush değil) |
| 217 | Offensive content | NEEDS A HUMAN | çizgi film örümcek kraliçe (opera divası, dantel korse, sekiz bacak çerçeveyi tutar); kan yok, korku sahnesi yok. `qa/SEF-TABAKA.jpg` maskot kareleri |
| 253 | Distinct from existing titles | NEEDS A HUMAN | örümcek / opera temalı slotlar olabilir; ad "Overture", opera sahnesi tahtası, ipek yol okuma, ağ düğümündeki çiy damlaları ve Three Acts ayrıştırır. Kapak/logo benzerliğine kişi bakmalı |
| 242 | Bet parameters from authenticate | PASS | kit: seviyeler `betLevels`, varsayılan `defaultBetLevel` (ai `betLevels`: açılış $1.50, üst uç $2.00, alt uç $1.00; `checks para` BTC 0,001 seviyeleri) |
| 187 | Active round restores bet | PASS | ai `activeRound`: açık tur kendi tutarıyla ($2.00) sürdü, end-round gönderildi; kit `kabuk-test devam` |
| 219 | Currencies | PASS | USD `$1,238.51`, EUR `€1,238.51`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,238`, USDT `1,238.51 USDT`, BTC `1,238.517800 BTC` / bahis `1.000000 BTC` (ai `para`); `checks para` |
| 273 | Sub-cent payouts | PASS | `checks tur`/`para`: kazanç tam ondalık, bakiye 2 ondalık kesik (RGS tutarı); `checks sayim` büyük kazanç sonda tam |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve SPIN → 0 `/wallet/play` (ai `zeroBalance`), ileti "Balance too low for this bet."; alımlarda "BALANCE TOO LOW" (`checks hata`) |
| 228 | Space bar | PASS | boşluk 1 tur oynattı, sayfa kaymadı (scrollY 0), varsayılan davranış engelli (ai `space`) |
| 227 | No scroll | PASS | `checks boyut` 390×844, 400×225, 1920×1080, 1280×720; ai 1024×576, 800×450, 425×812: kaydırma yok |
| 104 | Autoplay confirmation | PASS | kit: `bar-auto` panel açar (tur sayısı seç + başlat); `checks otomatik` 3 spin 3 istek |
| 31 | High-cost modes | PASS | Silk Thread 3× (aç/kapa), One Bite 100×, Aria / Duet / Finale 100×, Black Opera 300×, Mystery Cocoon 300× (aç/kapa): hepsi fiyatlı onay kartı, onaydan önce 0 play (`checks alim`, `ante`, `bite`, `mystery`) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`checks acilis` "one engine for shell and stage"); ses düğmesi hepsini keser. Kulakla denenmedi |
| 25 | RTP and max win | PASS | kurallar mod tablosu 8 satır: her biri 96.22% (ai `kurallar` rtpSatir 8) ve 25,000× (`qa/ai/kurallar.txt` 10 kez); `math/report.json` ile aynı |
| 24 | Every payout shown | PASS | Symbol Wins: 10 sembol × ulaşılan sütun (4/5/6/7) tutarları bahse göre (`checks kurallar`); WILD, COCOON ve damlalar açıklamalı |
| 26 | Win combinations | PASS | 1. sütundaki her sembol aynı sembol ya da WILD taşıyan komşu hücrelerden ipek yol örer; 4. sütuna ya da ötesine ulaşan yol en uzak sütuna göre öder; örnek yol resmi; damla katılma kuralı (2/4 hücre) = `engine.js` |
| 27 | Every mode described with cost | PASS | Silk Thread 3×, One Bite 100×, Aria / Duet / Finale 100×, Black Opera 300×, Mystery Cocoon 300×: özellik metni + mod tablosu = `publish/index.json` |
| 29 | Free games explained | PASS | 3/4/5+ COCOON → Duet / Black Opera / Opening Night; spin sayıları, Queen's Drop başlangıçları, Finale'de kalan damlalar, Black Opera'da büyüyen damlalar, bonusta 3+ COCOON ek spin, Opening Night en az 300× (ENCORE) yazılı |
| 235 | Every control explained | PASS | kit Controls bölümü: spin/stop, bet ±, autoplay, turbo, features, sound simgesiyle (`qa/ai/kurallar.txt` 196–212); menü ve geç düğmesinin adı metinde ayrıca geçmiyor (kitin ortak metni, Krampus ve Ogre'de aynı) |
| 185 | Disclaimer | PASS | Engine metninin bütün maddeleri (ai `kurallar` disclaimer 7/7), `game/ui/metin.js:52` |
| 266 | Mystery chances accurate | PASS | kural: "no bonus 25% · Duet 33% · Black Opera 34% · Opening Night 8%" = yayın katman payları (`math/report.json` mystery: 0,25 / 0,33 / 0,34 / 0,08) |
| 193 | Laptop 1024×576 | PASS + kişi | ai 1024×576'da tur oynadı, kaydırma yok, hata 0 |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 480×270, 800×450 0 hata; ai 800×450 tur; replay 400×225'te oynadı; kit `kabuk-test popout` 112/112 (`qa/kabuk/`) |
| 194 | Mobile 425×812 | PASS + kişi | ai `device=mobile` 425×812 tur, kaydırma yok, hata 0; ui-olcum 305–390 px genişlikler 0 hata |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | `lang=en` kurallar ve kartlar okundu; anahtar/undefined/NaN yok (ai `kurallar` anahtar false); `checks acilis` uyarı 0 |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ("BALANCE"), anahtar yok (ai `langZz`) |
| 77 | Social wording | PASS | `Kabuk.sosyalTara()` temiz (`checks social`); sosyal Game Info normal ile bölüm bölüm aynı şekil; "pay table" social'da "symbol table" |
| 78 | SC/GC, no $ | PASS | XSC `1,238.51 SC`, XGC `1,238.51 GC`, "$" 0 (ai `para`, `checks social`) |
| 225 | Mode names social | PASS | Silk Thread, One Bite, Aria, Duet, Finale, Black Opera, Mystery Cocoon, Opening Night; rozetler `1 SPIN`, `15 SPINS · SOFT`, `10 SPINS`, `6 SPINS · WILD`, `10 SPINS · GROW` |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC`, One Bite: "Base Play 2.00 SC / Feature Multiplier 100× / Total Play Worth 200.00 SC / Final Multiplier 44.55× / Total Win 89.10 SC", yasak 0, cüzdan çağrısı 0 (ai `replay400`) |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, altı satır, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount` (2 SC), `currency=XSC`, `social=true` kartta (ai `replay400`); `checks replay` USD |
| 173 | Watch again | PASS | tur bitince kart yeniden replay gösterir (ai `replay400` `again`) |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost, Payout Multiplier, Total Win (sosyal adları 188'de); tutarlar yuvarlanmaz |
| 243 | Replay at 400×225 | PASS | ai `replay400`: oynadı, kaydırma yok (`qa/ai/replay-400x225.jpg`) |
| — | 20 mod sınırı | PASS | 8 mod (`publish/index.json`) |

Ek: dış kaynak yok (`index.html` yalnız yerel; paket kapısı denetler). Konsol hatası: `checks` her grupta 0, ai `errors: []`.

## Kişinin bakacakları
1. [217] Kraliçenin örümcek bacakları ve ifadesi (`qa/SEF-TABAKA.jpg` maskot kareleri, büyük kazanç karesi).
2. [253] Örümcek/opera temalı mevcut slotlarla logo/kapak benzerliği (`store/onizleme-16x9.jpg`).
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken bonus ve büyük kazanç kulakla; sesler kulakla hiç dinlenmedi.
