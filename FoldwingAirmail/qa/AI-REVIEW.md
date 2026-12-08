# Foldwing Airmail — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`; 4 Aralık 2026)

**Özet:** 37 PASS (5'i ayrıca kişi bakışı ister: 193/194/195/107/172) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 1 N/A (266) · ek 3 PASS.
Oyun **çalıştırıldı**: yerel sahte RGS (`studio-kit/kits/ui-core/tools/mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar),
başsız Edge (`studio-kit/kits/tools/cdp.js`, sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`), arayüz ölçümü
`qa/ui-olcum/burst-aw/ozet.txt` (`node tools/ui-olcum.js`), ek denetim `node tools/ai.js` → `qa/ai/ai.log` (geçersiz `rgs_url`, sıfır bakiye,
boşluk tuşu, 9 para birimi, `lang=zz`, kurallar metni `qa/ai/kurallar.txt`, 400×225 sosyal replay, 1024×576 / 800×450 / 640×360 / 425×812 /
400×225 / 390×844 turları ve ekran görüntüleri).

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten ($1,000.00 / $1.00); adres yalnız `rgs_url` (`game/rgs/launch.js`, şemasız host'a https eklenir) |
| 274 | Invalid rgs_url | PASS | `rgs_url=example.invalid` → "CONNECTION PROBLEM The game server did not respond. Check your connection and reload the game. RELOAD" (ai.log `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play` `{ sessionID, amount, mode }`, tur sahnede oynar, bar toplamı = kitap |
| 275 | No Stake Engine loader | PASS | `game/` içinde ifade yalnız iki kod yorumunda (`game/engine.js:2`, `game/ui/metin.js:185`); yükleyici AsteraWorks açılışı + oyunun giriş kartları |
| 213 | Title | PASS | "Foldwing Airmail" (`game/index.html:6`, logo, yükleyici); yasak terim yok |
| 217 | Offensive content | NEEDS A HUMAN | kuzgun posta müdürü (kasket, yelek), kâğıt uçak, güvercin, posta salonu; kan/şiddet/çocuk yok (`qa/kanit/maskot.jpg`, `qa/SEF-TABAKA.jpg`) |
| 253 | Distinct from existing titles | NEEDS A HUMAN | kâğıt uçak + pirinç güvercinlik duvarı + katlama seçimi; bildiğimiz bir Burst/slot benzeri yok |
| 242 | Bet parameters from authenticate | PASS | kit: seviyeler `betLevels`, varsayılan `defaultBetLevel` (`checks tur`: 0,01–10 seviyeli, 0,01 varsayılanlı yapılandırmayla oynandı) |
| 187 | Active round restores bet | PASS | kit `kabuk` devam yolu (açık tur kendi `amount`'uyla sürer); oyun aynı kitabı oynatır |
| 219 | Currencies | PASS | USD `$1,237.51`, EUR `€1,237.51`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,237` / `¥1`, USDT `1,237.51 USDT`, BTC `1,237.517800 BTC` / `1.000000 BTC` (ai.log `para`) |
| 273 | Sub-cent payouts | PASS | `checks tur`: kazanç `$0.002` tam; bakiye ve bahis 2 ondalık kesik (`$999.99`) |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve FLY → 0 `/wallet/play`, "Balance too low for this bet." (ai.log `zeroBalance`); Express alımı da aynı kontrolden geçer |
| 228 | Space bar | PASS | kit `tus()` window keydown + `preventDefault`; ai.log `space`: boşluk tuşu 1 `/wallet/play`, 1 tur, `scrollY` 0 |
| 227 | No scroll | PASS | `checks boyut` 390×844, 400×225, 640×360, 800×450, 1280×720, 1920×1080; ai.js 1024×576, 800×450, 640×360, 425×812, 400×225, 390×844: kaydırma yok |
| 104 | Autoplay confirmation | PASS | kit: `bar-auto` panel açar (tur sayısı seç + başlat); `checks otomatik` |
| 31 | High-cost modes | PASS | Express Post 90×: kit onay kartı "$90.00", onaydan önce 0 play (`checks express`). LETTERS 3/5 = 3×/5× bahis, pilde TOTAL olarak yazılı (≤ 5×, tek basışta oynar; bedel görünür) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`Ses`: kabuk `Kabuk.ses`, sahne, müzik); ses düğmesi `Ses.sessiz`. `ses-cakisma` 6 koşuda ihlal 0 (normal, süper turbo, Express düz/turbo/durdurma). Kulakla denenmedi |
| 25 | RTP and max win | PASS | kurallar: "96.22% in every mode", "10,000× the bet in every mode" = `math/report.json` (10 mod) |
| 24 | Every payout shown | PASS | Win Values: üç duvarın 30'ar değeri (DART/GLIDER/STUNT tabloları, × bahis), Air Mail paketleri ×1,000 / ×2,000 / ×5,000 / ×10,000 |
| 26 | Win combinations | PASS | "How to win": uçağın üç sonu (göze iniş = değer × bahis, ıska = 0, tavan penceresi = Air Mail); LETTERS 1/3/5 ayrı uçar, tur toplamı ödenir |
| 27 | Every mode described with cost | PASS | Modes: 9 katlama × mektup modu (1×/3×/5×) ve Express Post 90× = `publish/index.json` |
| 29 | Free games explained | PASS | bedava tur yok; özel tur Express Post ve Air Mail kurallarda tanımlı (tetik, sonuç olasılıkları) |
| 235 | Every control explained | PASS | Controls: FLY/dur, LETTERS, katlama tepsisi, EXPRESS POST etiketi, bahis ±, otomatik, turbo, menü, ses, BEST (`qa/ai/kurallar.txt`) |
| 185 | Disclaimer | PASS | "Malfunction voids all wins and plays…" bütün maddeleriyle (ai.log `kurallar`: malfunction = true) |
| 266 | Mystery chances accurate | N/A | Mystery modu yok. Gösterilen sınıf olasılıkları (Dart/Glider/Stunt ıska ve sıralar, Express gold 1/7,98) motorun ağırlıklarından yazılır (`E.sinifP`) |
| 193 | Laptop 1024×576 | PASS + kişi | ai.log `boy1024x576`: 1 tur oynadı, kaydırma yok, hata yok (`qa/ai/boy-1024x576.jpg`) |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 480×270, 640×360, 800×450 (104 kontrol, 0 hata); ai.log `boy400x225`, `boy640x360`, `boy800x450` birer tur, kaydırma yok; replay 400×225'te oynadı |
| 194 | Mobile 425×812 | PASS + kişi | ai.log `boy425x812` ve `boy390x844`: birer tur, kaydırma ve hata yok; ui-olcum 305–390 px genişlikler |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no`; kit düğmeleri `touch-action: manipulation` |
| 239 | English | PASS | `lang=en`: kurallar ve kartlar okundu; anahtar/undefined/NaN yok; `checks acilis` uyarı 0 |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ve giriş kartları (ai.log `langZz`) |
| 77 | Social wording | PASS | `Kabuk.sosyalTara()` temiz (`checks social`); oyun metinlerinde bet/buy/pay yok; resimlerde yazı yalnız logo |
| 78 | SC/GC, no $ | PASS | XSC `1,237.51 SC`, XGC `1,237.51 GC`, "$" 0 (ai.log `para`, `checks social`) |
| 225 | Mode names social | PASS | Dart, Glider, Stunt, LETTERS, Express Post, Air Mail; mod kimlikleri (`dart3`, `express`…) temiz |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC` replay kartı: yasak kelime yok (ai.log `replay400`) |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, START, kitaptaki stunt3 turu stunt duvarında, cüzdan çağrısı 0 |
| 172 | Optional params | PASS + kişi | `amount`, `currency=XSC`, `lang` kartta (kit replay kartı, tutarlar yuvarlanmadan) |
| 173 | Watch again | PASS | kit: bitince kart yeniden aynı turu başlatır |
| 174 | Cost and multiplier | PASS | kit replay kartı 6 satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost, Payout Multiplier, Total Win (social adlarıyla) |
| 243 | Replay at 400×225 | PASS | ai.log `replay400`: kart 6 satırla (social adları: Base Play, Feature Multiplier, Total Play Worth, Final Multiplier), START, 1 tur, kaydırma yok (`qa/ai/replay-400x225.jpg`) |
| — | Static files only | PASS | `game/` içinde dış adres yalnız `sahne/lib/pixi.min.js` içindeki kullanılmayan dizgeler; paket kapısı denetler |
| — | Wins match the rules | PASS | `checks olaylar/secim/express/hava/maks`: bar toplamı her turda kitapla aynı |
| — | Console errors | PASS | `checks` her grupta "no page error" |

## Kişinin bakacakları
1. [217] Mr. Quill ve güvercin 1280×720 ve dikey ana ekranda (`qa/SEF-TABAKA.jpg`).
2. [253] Kâğıt uçak / posta temalı mevcut oyunlarla logo-kompozisyon benzerliği.
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken büyük kazanç, Air Mail ve Express Post kulakla; sesler kulakla hiç dinlenmedi.
5. [172] Studio'nun gerçek replay adresiyle `amount`/`currency`/`lang` (yerelde sahte RGS ile denendi).

## Sonraki adım
FAIL yok. Studio'ya yüklenince 193/194/195 gerçek oynatıcıda, 107 kulakla denenmeli.
