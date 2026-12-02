# Werewolf Curfew — Engine AI review öz denetimi (`orkestra/burst/ai-review/prompt.md`, 51 madde; 2 Aralık 2026)

**Özet:** 40 PASS (4'ü ayrıca kişi bakışı ister: 193/194/195/107) · 0 FAIL · 0 AT RISK · 2 NEEDS A HUMAN (217, 253) · 0 N/A.
Oyun **çalıştırıldı**: yerel sahte RGS (`studio-kit/kits/ui-core/tools/mock-rgs.js`, turlar `engine.js`'ten = yayın dosyalarıyla aynı kitaplar),
başsız Edge (`kits/tools/cdp.js`, sessiz). Davranış testleri `qa/checks/checks.json` (`node tools/checks.js`, tam koşu), arayüz ölçümü
`qa/ui-olcum/aw/ozet.txt` (10 boyut, 820 kontrol, 0 hata). Ek denetim betiği oturum dışında (Medusa'nınkinden uyarlandı, çıktı `qa/ai-kos.log`):
geçersiz `rgs_url`, sıfır bakiye, boşluk tuşu, 9 para birimi, `lang=zz`, kurallar metni, 400×225 sosyal replay, 1024×576 / 800×450 / 425×812.

## Önce başarısızlar
FAIL ve AT RISK yok.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `checks acilis`: bakiye ve bahis RGS'ten; adres yalnız `rgs_url` (`game/rgs/`, şemasız host'a https eklenir) |
| 274 | Invalid rgs_url | PASS | geçersiz adres → "CONNECTION PROBLEM Cannot reach the game server. Check your connection and reload the game. RELOAD" (ai-kos `invalidRgs`) |
| 183 | Bet sends play | PASS | `checks tur`: bir `/wallet/play`, tur sahnede oynar, tahta kitabın tahtası, ay penceresi kitabın evresi |
| 275 | No Stake Engine loader | PASS | `game/` içinde ifade yalnız iki kod yorumunda (`game/engine.js:2`, `game/ui/metin.js:184`); yükleyici AsteraWorks açılışı |
| 213 | Title | PASS | "Werewolf Curfew" (`game/index.html:6`, logo); yasak terim yok (Gates of / Bonanza … değil) |
| 217 | Offensive content | NEEDS A HUMAN | çizgi film kurt adam (gece takkesi, ekose gömlek), pençe izleri kapıda; kan yok, "kanlı ay" yalnız kızıl ay rengi. `orkestra/kanit02/AW27-maskot.jpg` |
| 253 | Distinct from existing titles | NEEDS A HUMAN | kurt adam teması yaygın; ad "Curfew" ile ayrışır, tahta barikatlı han kapısı, ay penceresi çarpanı. Mevcut kurt adam slotlarıyla kapak/logo benzerliğine kişi bakmalı |
| 242 | Bet parameters from authenticate | PASS | kit: seviyeler `betLevels`, varsayılan `defaultBetLevel` (`checks para`: BTC 0,001 seviyeleriyle açıldı) |
| 187 | Active round restores bet | PASS | kit `kabuk-test devam` (açık tur kendi `amount`'uyla sürer); oyun turu aynı kitapla oynatır |
| 219 | Currencies | PASS | USD `$1,235.24`, EUR `€…`, CAD `CA$…`, MXN `MX$…`, JPY `¥1,235`, USDT `1,235.24 USDT`, BTC `1,235.247800 BTC` / bahis `1.000000 BTC` (ai-kos `para`; `checks para` 12.345678 / 0.001000 BTC) |
| 273 | Sub-cent payouts | PASS | `checks tur`: 0,10 bahiste kazanç `$0.305` tam; bakiye `$1,000.20` (RGS 1000.205) 2 ondalık kesik; `checks sayim` büyük kazanç `$2.525` |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp turda 0, kazançta 1 end-round |
| 222 | Insufficient balance | PASS | bakiye 0: boşluk ve SPIN → 0 `/wallet/play` (ai-kos `zeroBalance`); kit iletisi "Balance too low for this bet.", alımlarda "BALANCE TOO LOW" |
| 228 | Space bar | PASS | boşluk tuşu 1 tur oynattı, sayfa kaymadı (ai-kos `space`) |
| 227 | No scroll | PASS | `checks boyut` 390×844, 400×225, 1920×1080, 1280×720; ai 1024×576, 800×450, 425×812: kaydırma yok |
| 104 | Autoplay confirmation | PASS | kit: `bar-auto` panel açar (tur sayısı seç + başlat); `checks otomatik` 3 spin 3 istek |
| 31 | High-cost modes | PASS | Howl 3× (aç/kapa), One Bad Night 100×, Curfew Bell 100×, Full Moon 300×, Mystery Moon 300×: hepsi fiyatlı onay kartı, onaydan önce 0 play (`checks alim`, `ante`, `gece`, `mystery`) |
| 107 | Sound off | PASS + kişi | bütün sesler tek motordan (`Ses`; sahne `Sahne.sfx`, kabuk `Kabuk.ses`; `checks acilis` "one engine"); ses düğmesi hepsini keser. Kulakla denenmedi |
| 25 | RTP and max win | PASS | kurallar mod tablosu 6 satır: her biri 96.22% ve 10,000× (ai-kos `kurallarRtp`); `math/report.json` ile aynı |
| 24 | Every payout shown | PASS | Symbol Wins: 10 sembol × 3/4/5/6 tutarları bahse göre (`checks kurallar`: 40 hücre); WILD ve BONUS açıklamalı |
| 26 | Win combinations | PASS | "40 fixed lines … 3 or more of the same symbol on adjacent reels from the leftmost reel", 40 hat resmi (SVG), ay evreleri ×1 → ×2 → ×5 → ×10 → ×25 |
| 27 | Every mode described with cost | PASS | Howl 3×, One Bad Night 100×, Curfew Bell 100×, Full Moon 300×, Mystery Moon 300×: özellik metni + mod tablosu = `publish/index.json` |
| 29 | Free games explained | PASS | 3/4/5 BONUS → Curfew Bell / Full Moon / Unhinged; spin sayıları, yapışkan pençeler, kanlı ay ×100, en az 300× ve ek spin kuralı yazılı |
| 235 | Every control explained | PASS | kit Controls bölümü 8 düğme (spin/stop, bet ±, autoplay, turbo, features, skip, menu, sound) simgesiyle (`kurallar.txt`) |
| 185 | Disclaimer | PASS | Engine metninin bütün maddeleri (ai-kos `disclaimer`: 7/7) |
| 266 | Mystery chances accurate | PASS | kural: "no bonus 25% · Curfew Bell 33% · Full Moon 34% · Unhinged 8%" = yayın katman payları (`math/report.json` mystery: 0,25 / 0,33 / 0,34 / 0,08) |
| 193 | Laptop 1024×576 | PASS + kişi | ai 1024×576'da tur oynadı, kaydırma yok |
| 195 | Popout S/L | PASS + kişi | ui-olcum 400×225, 800×450 0 hata; ai 800×450 tur; replay 400×225'te oynadı |
| 194 | Mobile 425×812 | PASS + kişi | ai `device=mobile` 425×812 tur; ui-olcum 305–390 px genişlikler 0 hata |
| 223 | Double-tap zoom | PASS | `game/index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | `lang=en` kurallar ve kartlar okundu; anahtar/undefined/NaN yok; `checks acilis` uyarı 0 |
| 240 | Invalid language | PASS | `lang=zz` → İngilizce bar ("BALANCE", "BET"), anahtar yok (ai-kos `langZz`) |
| 77 | Social wording | PASS | `Kabuk.sosyalTara()` temiz (`checks social`, 1601 metin + gizli DOM); sosyal Game Info normal ile bölüm bölüm aynı (6 bölüm, 10 sembol, 40 satır) |
| 78 | SC/GC, no $ | PASS | XSC `1,235.24 SC`, XGC `… GC`, "$" 0 (ai-kos `para`, `checks social`) |
| 225 | Mode names social | PASS | Howl, One Bad Night, Curfew Bell, Full Moon, Mystery Moon, Unhinged; mod kimlikleri temiz (`checks social` "Howl first") |
| 188 | Replay no restricted words | PASS | `social=true&currency=XSC`: "Base Play 2.00 SC / Feature Multiplier 300× / Total Play Worth 600.00 SC / Final Multiplier 197.5× / Total Win 395.00 SC", yasak 0 |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, kitaptaki tur sahnede, cüzdan çağrısı 0 |
| 172 | Optional params | PASS | `amount` (2 SC), `currency=XSC`, `social=true` kartta (ai-kos `replay400`); `checks replay` USD |
| 173 | Watch again | PASS | tur bitince kart yeniden "Start Replay" gösterir (ai-kos `replay400` `sonra`) |
| 174 | Cost and multiplier | PASS | 6 satır: Mode, Base Bet, Cost Multiplier, Total Bet Cost, Payout Multiplier, Total Win (`game/ui/metin.js`; sosyal adları 188'de); tutarlar yuvarlanmaz |
| 243 | Replay at 400×225 | PASS | ai-kos `replay400`: oynadı, kaydırma yok |
| — | 20 mod sınırı | PASS | 6 mod (`publish/index.json`) |

Ek: dış kaynak yok (`index.html` yalnız yerel; harici adresler yalnız `pixi.min.js` içindeki dizgelerde, çağrılmaz; paket kapısı denetler).
Konsol hatası: `checks` her grupta 0.

## Kişinin bakacakları
1. [217] Kurt adamın ifadesi ve pençe darbesi (`orkestra/kanit02/AW27-maskot.jpg`, `AW27-kazanc.jpg`).
2. [253] Kurt adam temalı mevcut slotlarla logo/kapak benzerliği (`store/onizleme-*.jpg`).
3. [193/194/195] Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812 dokunarak bir tur.
4. [107] Ses kapalıyken bonus ve büyük kazanç kulakla; sesler kulakla hiç dinlenmedi.
