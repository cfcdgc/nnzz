# Chameleon Showcase — Engine AI review öz denetimi (4 Aralık 2026, Aşama B ajanı)

**Oyun:** Chameleon Showcase (BunsGame, BG36), `BunsGame/oyun12`, ön yüz 1.0.0 (`game/oyun.js` `SURUM`), ui-core 0.4.0 + buns görünüm 3.3.0 (`game/ui/SURUM.json`).
**İstem:** `orkestra/burst/ai-review/prompt.md` (41 numaralı kılavuz + "Also worth checking").
**Kod:** `game/index.html`, `game/oyun.js`, `game/sahne-oyun.js`, kit `game/ui/{kabuk,arayuz,metin}.js`, `game/rgs/{launch,client,money}.js`, `game/ses/ses.js`;
`engine.js` = `game/engine.js` (`checks kurulum`: aynı dosya). Matematik: `publish/index.json`, `publish/lookUpTable_*_0.csv`, `math/report.json`.
**Yöntem:** oyun **çalıştırıldı**: `node tools/checks.js` tam koşu **99 kontrol, 0 FAIL** (`qa/checks/checks.json`, son koşu 4 Ara ~16:50 UTC, oyunun son haliyle). Yayın tabloları
ayrıca Python ile yeniden hesaplandı (RTP, maks., Mystery katman payları, satır sırası). Kit kopyası `tools/kit-kur.js` ile güncel (checks `kurulum`).

## Özet
**38 PASS · 0 FAIL · 0 AT RISK · 3 NEEDS A HUMAN · 0 N/A** (41 kılavuz). Ek maddeler: 20 mod sınırı PASS, yalnız statik dosya PASS,
kazançlar kurallarla aynı PASS, konsol hatası PASS (her grupta "no page error").

Bu denetimde düzeltilen: düz kazançta sahne kabuğa kazancı iki kez bildiriyordu (`hooks.win` başta ve sonda; `checks tur` FAIL). Artık çarpansız
kazançta yalnız bir kez (`sahne-oyun.js` `OLAY.win`). Kit kopyası `arayuz.js/.css` kitin gerisindeydi; `kit-kur.js` ile yenilendi. Sonra tam koşu 99/0.
Boşta durağan blok %39,8 idi: sembol nefesi, duvar itişi, logo nefesi ve çerçeve ışığı eklendi (bar dışı en kötü 1 sn %6,1); bonus sembolünün
boş klibindeki yanlış parça adı klip denetiminde yakalanıp düzeltildi; son tam checks 99/0, kanıt 6/6, ui-olcum 0 FAIL.
Ses çakışma denetiminde (`ses-cakisma.js`, 5 senaryo) iki ihlal düzeltildi: yavaşlayan her makarada anticipation döngüsü yeniden başlıyordu (artık tek döngü, reveal/slam/skip `Ses().dur('anticipation', 0.08)` ile kesiyor) ve üst üste binen sayaçlar aynı anda 3'ten çok `count_tick` çalıyordu (en çok 75 ms'de bir). Yeniden koşu 0 ihlal (`qa/ses/cakisma.json`). Popout testi oyunun kendi uzun metinleriyle 48/0 (`qa/popout/`); uzun kural paragrafları kısa paragraflara bölündü.

## Tam tablo
| ID | Guideline | Verdict | Evidence |
|---|---|---|---|
| 181 | Authenticates on launch | PASS | `rgs/client.js:115` `/wallet/authenticate`; adres yalnız `rgs_url`'den (`rgs/launch.js`); `checks acilis` "balance and bet come from the RGS" |
| 274 | Invalid rgs_url | PASS | `rgs/launch.js:59` geçersiz → `kind:'invalid'` → `ui/kabuk.js:1028` ölümcül hata ekranı, hiçbir şey oynanmaz; yedek host yok |
| 183 | Bet sends play | PASS | `checks tur`: kayıp spinde 1 play / 0 end-round; kazançta 1 end-round, bakiye = RGS. Motorun bütün olay türlerinin sahnede işleyicisi var (`sahne-oyun.js` `OLAY`: reveal, tongue, win, smashStart/Spin/End, fsTrigger, fsSpin, retrigger, floor, wincap, fsEnd, finalWin) |
| 275 | No Stake Engine loader | PASS | `index.html:21-34` yalnız yerel script; açılış kitin BunsGame girişi + oyunun 0.4.0 `giris` kartları |
| 213 | Title | PASS | "Chameleon Showcase" (`index.html:6`, `oyun.js`); Megaways / Gates of / Bonanza / Rush / Olympus / RTP kalıbı yok |
| 217 | Offensive content | NEEDS A HUMAN | Tema: mücevher vitrininde maskeli bukalemun hırsız; çekiçle cam kırma (Smash Round), lazer alarmı. Kan/şiddet/silah yok. Hırsızlık teması kişi kararı (liste 1) |
| 253 | Distinct from existing titles | NEEDS A HUMAN | 7×5 sıra/sütun koşuları, dilin yaladığı 0–3 WILD (koşuyu ikiye katlar), elmaslarla Smash Round (hold & win), 3 bonus. Benzer "jewel heist" slotlarıyla karşılaştırılmalı (liste 2) |
| 242 | Bet parameters from authenticate | PASS | Kit `rgs/money.js` + `kabuk.js` yalnız `betLevels`; `checks acilis` bakiye ve bahis RGS'ten |
| 187 | Active round restores bet | PASS | Kit `kabuk.js` `round.active` → bahis `round.amount`, tur oynatılır, end-round (oyun13 ile aynı kit 0.4.0) |
| 219 | Currencies | PASS | Kit `rgs/money.js` (USD/EUR/CAD/MXN/JPY 0 ondalık/USDT/BTC 6, XSC/XGC); `checks social` XGC'de "$" yok |
| 273 | Sub-cent payouts | PASS | `checks tur`: kuruş altı kazanç `$0.265` tam; bakiye 2 ondalık kesilir (`$1,000.16`, RGS 1000.165) |
| 221 | Zero-win no end-round | PASS | `checks tur`: kayıp spin 1 play, 0 end-round |
| 222 | Insufficient balance | PASS | Kit `kabuk.js` istekten önce bakiye kontrolü; `ERR_IPB` → `kabuk.js:402` özellik kapanır; `checks hata`: reddedilen play yeniden gönderilmez |
| 228 | Space bar | PASS | Kit `kabuk.js` keydown Space = spin / devam (`:407`, `:554`); menü açıkken etkisiz |
| 227 | No scroll | PASS | `index.html:8-9` `overflow:hidden`, `#wrap position:fixed`; `checks boyut` 4 boyutta "nothing scrolls" |
| 104 | Autoplay confirmation | PASS | Kit: AUTO paneli açar, sayı seçilip "Start" ile başlar; `checks otomatik` 3 spin → 3 play, sonra boşta |
| 31 | High-cost modes | PASS | `cost > 2`: One Smash 70×, Lights Out 29×, Crown Room 93×, Mystery Case 109× (aç-kapa) (`publish/index.json`). `checks alim`: alımdan önce onay; Inside Job 2× aç-kapa |
| 107 | Sound off | PASS | Bütün sesler tek motordan: sahne `Sahne.sfx` → `Ses`, kabuk `Kabuk.ses.bagla` → `Ses` (`oyun.js` `sesKur`); `checks acilis` "one engine for shell and stage" |
| 25 | RTP and max win | PASS | Kurallar her modun RTP'sini `math/report.json`'dan ve 5,000× maks.'ı yazıyor (`oyun.js` `kurallar`). Tablolardan yeniden hesap: base, ante, onesmash, lights, crown **%96,6900**, mystery **%96,6901**; her modda en büyük ödeme 5000× |
| 24 | Every payout shown | PASS | `checks kurallar`: ödeme tablosu 45 hücre, bahse göre tutar; değerler `E.T.pay`; WILD ve BONUS'un kendi ödemesi olmadığı yazılı |
| 26 | Win combinations | PASS | `oyun.js` `kurallar`: 7×5, sıra ya da sütunda 3–7 bitişik aynı mücevher; WILD yalnız dilden gelir ve koşuyu ikiye katlar (motor `evalRuns`/`runCells`); maks. kazançta tur biter |
| 27 | Every mode described with cost | PASS | 6 mod menüde + "Modes" tablosunda maliyetiyle (`checks alim` fiyatlar = bahis × maliyet); Blue Heart gizli, satılmaz, kurallarda anlatılır |
| 29 | Free games explained | PASS | `oyun.js` `kurallar`: 3/4/5 siren → Lights Out 10 / Crown Room 12 / Blue Heart 10 spin; tekrar tetikleme ve üst sınır motordan (`E.T`) |
| 235 | Every control explained | PASS | Kitin "Controls" bölümü barın bütün düğmeleri; `checks social`: normal ve social 6 bölüm aynı |
| 185 | Disclaimer | PASS | `ui/metin.js:52` `rules.disc`, "General" bölümünde, social'da da |
| 266 | Chances accurate | PASS | Kurallardaki Mystery payları %57 / %35 / %8 (`oyun.js:35`, `E.T.mystery.p`) = yayın tablosu katman payları **%57,00000 / %35,00000 / %8,00000** |
| 193 | Laptop 1024×576 | PASS | `ui-olcum` 10 boyutta 820 kontrol 0 FAIL (`qa/ui-olcum/buns/ozet.txt`); tahta + çerçeve 1280×720'de ekran yüksekliğinin %82,2'si |
| 195 | Popout S/L | PASS | `tools/popout-oyun.js` (kitin ölçüm işlevi, oyunun kendi uzun metinleriyle) 8 boyutta menü, Crown Room BUY fare tıklaması → onay, ayarlar, kurallar, otomatik: `qa/popout/ozet.txt`; `checks boyut` 400×225 kaydırma yok |
| 194 | Mobile 425×812 | NEEDS A HUMAN | `checks boyut` 390×844, `ui-olcum` dikey boyutlar; gerçek telefonda dokunarak denenmedi (liste 3) |
| 223 | Double-tap zoom | PASS | `index.html:5` `maximum-scale=1,user-scalable=no` |
| 239 | English | PASS | Bütün oyun metinleri İngilizce; `checks acilis` kabuk uyarısı yok |
| 240 | Invalid language | PASS | `rgs/launch.js:32-36` bilinmeyen dil → `en`; eksik anahtar İngilizceye düşer |
| 77 | Social wording | PASS | `checks social`: `Kabuk.sosyalTara()` temiz; her oyuncu metninin elle yazılmış social ikizi var (`oyun.js` `ikiz`, `S(…)`) |
| 78 | SC/GC, no $ | PASS | `checks social`: XGC'de "$" yok |
| 225 | Mode names social | PASS | Base game, Inside Job, One Smash, Lights Out, Crown Room, Mystery Case, Blue Heart; kimlikler `base, ante, onesmash, lights, crown, mystery` |
| 188 | Replay no restricted words | PASS | Kit replay kartı social adları (Base Play / Feature Multiplier / Total Play Worth / Final Multiplier); `checks social` tarama temiz |
| 171 | Replay loads and plays | PASS | `checks replay`: kart önce, kayıtlı tur sahnede oynuyor, cüzdan çağrısı 0 (`rgs/client.js:140` yalnız `GET /bet/replay/…`) |
| 172 | Optional params | PASS | Kit: `amount`, `currency`, `lang` (`rgs/launch.js:52` geçersiz amount yok sayılır) |
| 173 | Watch again | PASS | Kit replay kartı bitince "Play Again" |
| 174 | Cost and multiplier | PASS | `checks replay`: altı satır baştan; tutarlar yuvarlanmadan |
| 243 | Replay at 400×225 | PASS | Kit replay kartı ui-olcum'da 400×225 ölçülüyor; `checks boyut` 400×225 kaydırma yok |
| 20 mod | Mod sınırı | PASS | 6 mod (`publish/index.json`); her tablo id sırasında (yeniden hesapta `ordered: True`) |
| Ek | Yalnız statik dosya | PASS | `index.html:21-34` yerel script; PixiJS `sahne/lib/`, fontlar kit görünümünde |
| Ek | Kazançlar kurallarla aynı | PASS | Sahne tutarı kitaptan: `checks tur/alim/skip/buyuk/maks/smash` bakiye ve kart tutarı = RGS; `math/verify.js` geçti (`checks kurulum`) |
| Ek | Konsol hataları | PASS | `checks` her grupta "no page error"; sahne kırılırsa tur yine RGS'te kapanıp ödeniyor (`checks hata`) |

## Kişinin bakacakları
1. **[217]** hırsızlık teması (maskeli bukalemun, cam kıran çekiç, lazer alarmı) platform için uygun mu.
2. **[253]** Stake'te "mücevher soygunu / bukalemun" temalı ya da "dil WILD + elmas hold & win" mekanikli çok benzer oyun var mı.
3. **[194]** gerçek telefon 425×812, `device=mobile`: dokunarak spin, menü, onay, Mystery Case, bonus kartı; dikeyde maskot tahtayı örtmüyor.

## Düzeltilmesi gerekenler
Zorunlu yok. Bu denetimde yapılan düzeltmeler yukarıda; sonrasında tam checks 99/0.
