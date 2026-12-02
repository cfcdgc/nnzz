# Jaguar Heartbreak — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`, 51 madde; 2 Aralık 2026)

**Özet:** 40 PASS (4'ü ayrıca kişi bakışı ister: 193/194/195/107) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 0 N/A.
Oyun **çalıştırıldı**: yerel sahte RGS (`studio-kit/kits/ui-core/tools/mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar),
başsız Edge (`cdp.js`, sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`, 24 grup), arayüz ölçümü
`qa/ui-olcum/aw/ozet.txt` (820 kontrol, 0 hata). Ek denetim betiği `tools/ai-denetim.js` (çıktı `qa/ai/ai.json`, kurallar metni
`qa/ai/kurallar.txt`, görüntüler `qa/ai/*.jpg`): geçersiz `rgs_url`, sıfır bakiye, boşluk tuşu, bahis seviyeleri, açık tur,
9 para birimi, `lang=zz`, kurallar metni, 400×225 sosyal replay, 1024×576 / 800×450 / 425×812.

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (kit `launch`, şemasız host'a https eklenir) |
| 274 | Invalid rgs_url | PASS | geçersiz `rgs_url` → "CONNECTION PROBLEM Cannot reach the game server. Check your connection and reload the game. RELOAD", RGS çağrısı 0 (ai.json `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play` `{ sessionID, amount, mode }`, tur sahnede oynar, tahta kitabın son tahtası |
| 275 | No Stake Engine loader | PASS | yükleyicide Stake Engine yazısı yok (ai.json `loader:false`); açılış AsteraWorks kiti |
| 213 | Title | PASS | "Jaguar Heartbreak" (`game/index.html`, logo, yükleyici); yasak terim yok (Gates of / Bonanza / Rush … değil) |
| 217 | Offensive content | NEEDS A HUMAN | Jaguar maskot kazançta parlayan kalbini tahtaya fırlatır (anatomik değil, kan yok); Mezoamerika teması (obsidyen, tüylü yılan, güneş diski), insan kurban imgesi yok. `orkestra/kanit02/AW29-maskot.jpg` |
| 253 | Distinct from existing titles | NEEDS A HUMAN | Jaguar / Aztek teması yaygın; `orkestra/stake-adlar-2aralik.txt` (9.897 oyun): "Jaguar" geçen 3 ad (Jade Jaguar, Jade Jaguar Eclipse, Jaguar Sun), "Heartbreak" 0; ad, basamaklı piramit tahta (5-6-7-7-6-5) ve güneş diski çarpanı farklı. "Jaguar Sun" ile görsel benzerlik kişi bakışı ister |
| 242 | Bet parameters from authenticate | PASS | `defaultBetLevel` 1,50 → açılış $1.50; seviyeler RGS'ten, üst $2.00, alt $1.00 (ai.json `betLevels`) |
| 187 | Active round restores bet | PASS | açık turla açılışta bahis turun kendi tutarıyla $2.00 gösterildi, tur kapatıldı (ai.json `activeRound`) |
| 219 | Currencies | PASS | USD `$1,242.27`, EUR `€1,242.27`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,242` (kazanç `¥5.76` tam), USDT `1,242.27 USDT`, BTC `1,242.277800 BTC` (ai.json `para`) |
| 273 | Sub-cent payouts | PASS | `checks tur`: 0,10 bahiste kazanç tam ondalıkla, bakiye 2 ondalık kesik (kit ui-core 0.3.0) |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve SPIN → 0 `/wallet/play`, ileti "Balance too low for this bet." (ai.json `zeroBalance`) |
| 228 | Space bar | PASS | boşluk 1 tur oynattı, varsayılan engellendi, `scrollY` 0 (ai.json `space`) |
| 227 | No scroll | PASS | `checks boyut` (390×844, 400×225, 1280×720, 1920×1080) ve ai-denetim 1024×576, 800×450, 425×812: kaydırma yok |
| 104 | Autoplay confirmation | PASS | kit: otomatik oyun paneli (tur sayısı + başlat); `checks otomatik` |
| 31 | High-cost modes | PASS | War Drums 3×, Obsidian Strike 100×, Mystery Sun 300× (aç/kapa) ve Fifth Sun 100×, Feathered Serpent 300× (alım): fiyatlı onay kartı, onaydan önce 0 play (`checks alim`, `ante`, `strike`, `mystery`) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`Ses`), ses düğmesi hepsini keser; `checks ses` her sahne sesinin pakette ve listede olduğunu doğrular. Kulakla denenmedi |
| 25 | RTP and max win | PASS | kurallar mod tablosu 6 satır, her biri 96.22% ve 10,000× (ai.json `kurallar.rtpSatir 6`, `maks 8`); `math/report.json` ile aynı |
| 24 | Every payout shown | PASS | 10 sembol × 3/4/5/6 = 40 tutar, "0.004× to 0.300× per way"; `checks kurallar` sayfadaki her değeri motor `PAYTABLE` ile karşılaştırır. WILD yerine geçer, BONUS ödemez |
| 26 | Win combinations | PASS | "44,100 ways: 3 or more … adjacent reels, starting from the leftmost reel", yol sayısı çarpımı, yalnız en uzun dizi, ödeme birimi binde bir bahis, spin kazancı 0,01×'e aşağı yuvarlanır, disk çarpanı |
| 27 | Every mode described with cost | PASS | War Drums 3×, Obsidian Strike 100× (kazanana kadar yeniden döner), Fifth Sun 100×, Feathered Serpent 300×, Mystery Sun 300×: özellik metni + mod tablosu = `publish/index.json` |
| 29 | Free games explained | PASS | 3/4/5+ BONUS → Fifth Sun 8 / Feathered Serpent 8 / Night of the Jaguar 12 FS; Night: düz tahta 117,649 yol, en az 300× ("topped up to 300×"), satın alınamaz |
| 235 | Every control explained | PASS | kit Controls bölümü: spin/stop, bet ±, autoplay, turbo, features, skip, menu, sound (`qa/ai/kurallar.txt`) |
| 185 | Disclaimer | PASS | Engine metninin bütün maddeleri (ai.json `disclaimer 7/7`) |
| 266 | Mystery chances accurate | PASS | kural: "25% no bonus, 33% Fifth Sun, 34% Feathered Serpent, 8% Night of the Jaguar" = motor `MYSTERY.p` [.25,.33,.34,.08] (`checks kurallar`); kart ve levha yok, sonuç satın alma spinindeki BONUS sayısı |
| 193 | Laptop 1024×576 | PASS + kişi | ai-denetim 1024×576'da tur oynadı, kaydırma yok, hata 0 (`qa/ai/boyut-1024x576.jpg`) |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 800×450 0 hata; ai-denetim 800×450 tur; replay 400×225'te oynadı |
| 194 | Mobile 425×812 | PASS + kişi | ai-denetim `device=mobile` 425×812 tur; ui-olcum 305–390 px genişlikler 0 hata |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | kurallar ve kartlar İngilizce; anahtar/undefined/NaN yok (ai.json `kurallar.anahtar:false`) |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ("BALANCE"), anahtar yok (ai.json `langZz`) |
| 77 | Social wording | PASS | `Kabuk.sosyalTara()` temiz (`checks social`); sosyal kurallarda "Pay" → "Award", "Pays" → "Wins" |
| 78 | SC/GC, no $ | PASS | XSC `1,242.27 SC`, XGC `1,242.27 GC`, "$" yok (ai.json `para`, `checks social`) |
| 225 | Mode names social | PASS | War Drums, Obsidian Strike, Fifth Sun, Feathered Serpent, Mystery Sun, Night of the Jaguar; mod kimlikleri temiz |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC`: "Base Play 2.00 SC / Feature Multiplier 100× / Total Play Worth 200.00 SC / Final Multiplier 1.5× / Total Win 3.00 SC", yasak 0 |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, START, kitaptaki tur sahnede, cüzdan çağrısı 0 (ai.json `replay400.wallet 0`) |
| 172 | Optional params | PASS | `amount`, `currency=XSC`/`USD`, `lang` kartta |
| 173 | Watch again | PASS | bitince kart yeniden açılır ve aynı turu başlatır (ai.json `replay400.again`) |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Bet, Cost ×, Real cost, Payout ×, Win (social adlarıyla) |
| 243 | Replay at 400×225 | PASS | ai.json `replay400`: oynadı, kaydırma yok (`qa/ai/replay-400x225.jpg`) |
| — | 20 mod sınırı | PASS | 6 mod (`publish/index.json`) |

Ek: dış kaynak yok (`index.html` yalnız yerel; paket kapısı denetler). Konsol hatası: ai-denetim 0, `checks` her grupta 0.

## Kişinin bakacakları
1. [217] Kalp fırlatma ve Mezoamerika imgeleri (`orkestra/kanit02/AW29-maskot.jpg`, `AW29-kazanc.jpg`).
2. [253] Jaguar / Aztek temalı mevcut slotlarla ad ve kompozisyon benzerliği.
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken bonus ve büyük kazanç kulakla; sesler kulakla hiç dinlenmedi.
