# Medusa Statuary — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`, 51 madde; 2 Aralık 2026)

**Özet:** 40 PASS (4'ü ayrıca kişi bakışı ister: 193/194/195/107) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 0 N/A.
Oyun **çalıştırıldı**: yerel sahte RGS (`studio-kit/kits/ui-core/tools/mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar),
başsız Edge (`kits/tools/cdp.js`, sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`), arayüz ölçümü
`qa/ui-olcum/aw/ozet.txt` (10 boyut, 820 kontrol, 0 hata). Ek denetim betiği oturum dışında (`scratchpad/ai/ai.js`, çıktı `ai.log`):
geçersiz `rgs_url`, sıfır bakiye, boşluk tuşu, 9 para birimi, `lang=zz`, kurallar metni, 400×225 sosyal replay, 1024×576 / 800×450 / 425×812.

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten ($1,000.00 / $1.00); adres yalnız `rgs_url` (`game/rgs/launch.js`, şemasız host'a https eklenir) |
| 274 | Invalid rgs_url | PASS | `rgs_url=example.com` → "CONNECTION PROBLEM Cannot reach the game server. Check your connection and reload the game. RELOAD" (ai.log `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play` `{ sessionID, amount, mode }`, tur sahnede oynar, tahta kitabın son tahtası |
| 275 | No Stake Engine loader | PASS | `game/` içinde ifade yalnız iki kod yorumunda (`game/engine.js:3`, `game/ui/metin.js:184`); yükleyici AsteraWorks açılışı |
| 213 | Title | PASS | "Medusa Statuary" (`game/index.html:6`, logo, yükleyici); yasak terim yok (Gates of / Bonanza / Rush … değil) |
| 217 | Offensive content | NEEDS A HUMAN | Medusa yetişkin gorgon, göğüs zırhlı; kan/yara yok, taşlaşma gri taş. `orkestra/kanit02/AW31-maskot.jpg` |
| 253 | Distinct from existing titles | NEEDS A HUMAN | Medusa teması yaygın (ör. "Gaze of Medusa" adında oyunlar); ad, tahta (mermer kaide), heykel-kaide çarpanı farklı; adlarda "Gaze" yok |
| 242 | Bet parameters from authenticate | PASS | kit: seviyeler `betLevels`, varsayılan `defaultBetLevel` (`checks tur`: 0,10 varsayılanlı yapılandırmada $0.10 açıldı) |
| 187 | Active round restores bet | PASS | kit `kabuk-test devam` (açık tur kendi `amount`'uyla sürer); oyun turu aynı kitapla oynatır |
| 219 | Currencies | PASS | USD `$1,237.51`, EUR `€…`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,237`/`¥1`, USDT `1,237.51 USDT`, BTC `1,237.517800 BTC`/`1.000000 BTC` (ai.log `para`) |
| 273 | Sub-cent payouts | PASS | `checks tur`: 0,10 bahiste kazanç `$0.395` tam; bakiye `$1,000.29` (RGS 1000.295) 2 ondalık kesik |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve SPIN → 0 `/wallet/play` (ai.log `zeroBalance`); kit iletisi "Balance too low for this bet." (`game/ui/metin.js:64`), alımlarda "BALANCE TOO LOW" |
| 228 | Space bar | PASS | boşluk tuşu 1 tur oynattı, sayfa kaymadı (ai.log `space`) |
| 227 | No scroll | PASS | `checks boyut` 390×844, 400×225, 1920×1080, 1280×720; ai.js 1024×576, 800×450, 425×812: kaydırma yok |
| 104 | Autoplay confirmation | PASS | kit: `bar-auto` panel açar (tur sayısı seç + başlat); `checks otomatik` |
| 31 | High-cost modes | PASS | Hiss 3×, One Glance 100×, Mystery Stare 300× (aç/kapa) ve Stone Garden 100×, Gorgon Glare 300× (alım): hepsi fiyatlı onay kartı ("$100.00"), onaydan önce 0 play (`checks alim`, `ante`, `glance`, `mystery`) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`Ses`; sahne `Sahne.sfx`, kabuk `Kabuk.ses`, müzik `Ses.muzik`, `game/oyun.js` `sesKur`); ses düğmesi `Ses.sessiz`. Kulakla bonus ve büyük kazançta denenmedi |
| 25 | RTP and max win | PASS | kurallar mod tablosu 6 satır: her biri 96.22% ve 10,000× (ai.log `kurallarRtp`); `math/report.json` ile aynı |
| 24 | Every payout shown | PASS | Symbol Wins: 9 sembol × 3/4/5/6 tutarları bahse göre (`checks kurallar`: 36 hücre); WILD H1 gibi öder, BONUS ödemez |
| 26 | Win combinations | PASS | "11 lines: the 5 rows and the 6 columns … best run of 3 to 6", kaide çarpanı toplamı, heykel tırmanması, respin, ufalanma (`game/oyun.js` how/feat) |
| 27 | Every mode described with cost | PASS | Hiss 3×, One Glance 100×, Stone Garden 100×, Gorgon Glare 300×, Mystery Stare 300×: özellik metni + mod tablosu = `publish/index.json` |
| 29 | Free games explained | PASS | 3/4/5–6 madalyon → Stone Garden / Gorgon Glare / Unveiled; sayaç 3 (Unveiled 4), her yeni heykel sayacı başa alır; Unveiled en az 300× |
| 235 | Every control explained | PASS | kit Controls bölümü: spin/stop, bet ±, autoplay, turbo, features, skip, menu, sound (ai.log `kurallar.txt`) |
| 185 | Disclaimer | PASS | Engine metninin bütün maddeleri (ai.log `disclaimer`: 7/7) |
| 266 | Mystery chances accurate | PASS | kural: "no bonus 25% · Stone Garden 33% · Gorgon Glare 34% · Unveiled 8%" = yayın ağırlıkları (`math/DURUM.md`, `mystery-taban.log`, katman payları kesin) |
| 193 | Laptop 1024×576 | PASS + kişi | ai.js 1024×576'da tur oynadı, kaydırma yok |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 800×450 0 hata; ai.js 800×450 tur; replay 400×225'te oynadı |
| 194 | Mobile 425×812 | PASS + kişi | ai.js `device=mobile` 425×812 tur; ui-olcum 305–390 px genişlikler 0 hata |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | `lang=en` kurallar ve kartlar okundu; anahtar/undefined/NaN yok; `checks acilis` uyarı 0 |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ("BALANCE", "BET"), anahtar yok (ai.log `langZz`) |
| 77 | Social wording | PASS | `Kabuk.sosyalTara()` temiz (`checks social`); sosyal kurallar normal ile bölüm bölüm aynı; oyun içi resimlerde yazı yalnız logo |
| 78 | SC/GC, no $ | PASS | XSC `1,237.51 SC`, XGC `1,237.51 GC`, "$" 0 (ai.log `para`, `checks social`) |
| 225 | Mode names social | PASS | Hiss, One Glance, Stone Garden, Gorgon Glare, Mystery Stare, Unveiled; mod kimlikleri temiz |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC`: "Base Play 2.00 SC / Feature Multiplier 300× / Total Play Worth 600.00 SC / Final Multiplier / Total Win", yasak 0 |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, START, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount=2`, `currency=XSC`/`USD`, `lang` kartta |
| 173 | Watch again | PASS | bitince kart yeniden "Start Replay" ile aynı turu başlatır |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Bet, Cost ×300, Real cost, Payout, Win |
| 243 | Replay at 400×225 | PASS | ai.log `replay400`: oynadı, kaydırma yok |
| — | 20 mod sınırı | PASS | 6 mod (`publish/index.json`) |

Ek: dış kaynak yok (`index.html` yalnız yerel; paket kapısı denetler). Konsol hatası: `checks` her grupta 0.

## Kişinin bakacakları
1. [217] Medusa'nın kıyafeti 1280×720 ve dikey ana ekranda (`orkestra/kanit02/AW31-maskot.jpg`).
2. [253] "Medusa" temalı mevcut slotlarla (Gaze of Medusa vb.) logo/kompozisyon benzerliği.
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken bonus ve büyük kazanç kulakla; sesler kulakla hiç dinlenmedi.
