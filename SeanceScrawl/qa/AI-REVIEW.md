36 PASS · 0 FAIL · 0 AT RISK · 5 NEEDS A HUMAN · 1 N/A (düzeltmelerden sonra, 4 Aralık 2026; ilk statik denetim: 33 PASS · 1 FAIL · 2 AT RISK)

## Düzeltmeler sonrası yeniden karar (Aşama B ajanı, 4 Aralık 2026)
- **[217] FAIL → PASS.** The Twins yetişkin olarak yeniden çizildi: altmışlarında, bıyıklı, melon şapkalı iki vodvil kardeş + beyaz eldivenli
  yetişkin elleri (`art/gen/istem/r3_ikizler.txt`, kesim `art/tools/kes-hepsi.py` r3 bloğu → `game/assets/art/spirit-twins.webp`,
  `hand-twins-l/r.webp`). Oyun metninde çocuk sözcüğü yok. (Eski `art/gen/prompts/k2_v1.txt` yalnız K2 stil karesinin kaynağı, oyuna girmez.)
- **[107] AT RISK → PASS.** `game/oyun.js` `baslat(o)` artık `Kabuk.baslat`'tan önce `sesKur(o.ui)` çağırıyor, `yukle` çağırmıyor; açılış damgası da
  kayıtlı sessiz ayarını tutan `Ses` motorundan geçer. Kit tarafındaki öneri `orkestra/istekler-kit.md`'ye yazıldı. Kulakla doğrulanmadı.
- **[266] AT RISK → PASS.** `math/run.js` `oneIn` ve `maxWinOneIn` artık yuvarlıyor; `run.js` yeniden koştu (kitaplar aynı), `verify.js` "All checks
  passed.". Gösterilen: Poltergeist 1 in 2.31, max win 1 in 47,619,048 · 20,408,163 · 3,429,353 · 20,032.

---
(Aşağısı ilk statik denetimin metni, değiştirilmedi.)

33 PASS · 1 FAIL · 2 AT RISK · 5 NEEDS A HUMAN · 1 N/A (statik denetim)

# Seance Scrawl — Engine AI review öz denetimi (orkestra/burst/ai-review/prompt.md, 4 Aralık 2026)

**Özet:** yalnız kod ve metin okundu; oyun **çalıştırılmadı**, tarayıcı açılmadı, hiçbir dosya değiştirilmedi (bu rapor hariç).
Matematik sayıları `publish/lookUpTable_*_0.csv` dosyalarından yeniden hesaplandı (betik oturum dışında:
`C:\Users\cifci\AppData\Local\Temp\claude\s\225395081225\scratchpad\lut.js`). Bir görsel küçük boyutta açıldı (`spirit-twins.webp`, [217] için).
Harita: PixiJS 8 tek tuval (`game/sahne-oyun.js` + `game/sahne/*.js`), derleme yok (klasik script, `game/index.html` yükleme sırası), kabuk ve görünüm
`game/ui/` (ui-core 0.4.0, `burst-aw`), RGS `game/rgs/` (launch/money/client), ses `game/ses/ses.js`. Modlar (`publish/index.json`):
granny 1×, twins 1×, poltergeist 1× (SPIRIT seçimi), midnight 80× (Midnight Sitting, onaylı tek alım). Bedava spin, Mystery, ante yok.

## Önce başarısızlar

- **[217] No offensive or inappropriate content: FAIL**
  - **Found:** "The Twins" ruhu iki çocuk olarak çizilmiş: `game/assets/art/spirit-twins.webp` (küçük önizlemeyle bakıldı: yuvarlak yanaklı iki küçük
    oğlan, denizci yakası ve şapka). Üretim istemi de bunu söylüyor: `art/gen/istem/r1_ruhlar.txt:3` "two mischievous ghost twin **boys** in sailor
    collars and caps"; `SEF-NOTLARI.md:39` "Twins iki küçük el" (`hand-twins-l/r.webp`, planşeti tutan eller). Kılavuz: "no imagery of minors (babies,
    children, teenagers)". Portre duvarda her zaman görünür (seçim), kurallarda The Twins kartında (`game/oyun.js:53`) ve K2 kapak istemlerinde
    (`art/gen/prompts/k2_v1.txt:10`) var.
  - **Fix:** The Twins'i açıkça yetişkin ikizler olarak yeniden çiz (ör. bıyıklı, yaşlı vodvil kardeşler / iki beyefendi hayalet); `spirit-twins.webp`
    ve `hand-twins-l.webp` / `hand-twins-r.webp` aynı boyut ve kesimle değiştirilir (kod değişmez). `store-art/fg-16x9.png`, `fg-3x4.png` ve kapak
    önizlemelerinde ikizler varsa onlar da. Ad "The Twins" kalabilir.

- **[107] Sound can be turned off: AT RISK**
  - **Found:** bütün oyun sesi tek motordan geçiyor ve ses düğmesi hepsini kesiyor: `game/oyun.js:120` `sesAyar` → `Ses.sessiz`, `game/ses/ses.js:725-729`
    ana kazancı 0'a çeker ve çalan sesleri keser; sahne `Sahne.sfx.bagla` ve kabuk `Kabuk.ses.bagla` aynı motora (`game/oyun.js:125-130`). Tek açık:
    marka açılışının damga sesi. `game/ui/kabuk.js:1024` `cal('acilis')` açılış başlarken çağrılır; o anda `Ses` henüz bağlı değil (`sesKur` yalnız
    `yukle` içinde, `game/oyun.js:107`) ve kabuğun kendi sessiz bayrağı henüz kayıtlı ayardan yüklenmemiş (`sesAyar()` ilk kez `kabuk.js:1087`'de).
    Bu yüzden ses kapalıyken sayfa yeniden açılırsa kit `new Audio()` ile `ui/ses/ui_stamp*.mp3`'ü çalar (`kabuk.js:229-233`, `gorunum/skin.js:129`);
    tarayıcı o anda otomatik oynatmaya izin veriyorsa duyulur.
  - **Fix:** `game/oyun.js` `baslat(o)` içinde `Kabuk.baslat`'tan önce `sesKur(o.ui)` çağır (ve `yukle`'deki çağrıyı kaldır), böylece açılış sesi de
    kayıtlı sessiz ayarını tutan `Ses` motorundan geçer. (Kit tarafı düzeltme şefin işi: `kabuk.js` `kur()` başında `A.kabuk.ses.sessiz = S.muted`.)
    Sonra: ses kapalı → yeniden yükle → açılışta ses yok, bunu bir kişi dinleyerek doğrulasın.

- **[266] Displayed chances are accurate: AT RISK**
  - **Found:** Mystery yok, ama kurallar olasılık gösteriyor (`game/oyun.js:48-49`, `:60`). Tablolardan yeniden hesap: Granny isabet 1/2.0904 (gösterilen
    2.09), Twins 1/2.0110 (2.01), **Poltergeist 1/2.3085 → gösterilen "1 in 2.3"** (doğru yuvarlama 2.31); ≥100× 1/3,697.77 · 2,368.36 · 2,584.87
    (gösterilen 3,698 · 2,368 · 2,585 doğru); max win 1/47,619,047.6 · 20,408,163.3 · 3,429,352.8 · 20,032.1 (gösterilen 47,619,047 · 20,408,163 ·
    3,429,352 · 20,032: en çok 1 birim kesik); Midnight "fiyatı kadar kazanır" 1/5.58 doğru; "every Midnight Sitting wins something" doğru (en düşük
    ödeme 10×). Neden: `math/run.js:61` `oneIn` ve `:66` `maxWinOneIn` BigInt bölmesiyle **keser**, yuvarlamaz.
  - **Fix:** en az değişiklik `game/oyun.js:48` içinde `R[m].hitOneIn` yerine `1 / R[m].hitRate` (→ 2.31). Kalıcı çözüm `math/run.js` `oneIn` ve
    `maxWinOneIn`'de yuvarlama, sonra `run.js` yeniden (motor deterministik, kitaplar değişmez) ve `verify.js`.

## Tam tablo

| ID | Guideline | Verdict | Evidence |
| --- | --- | --- | --- |
| 181 | Authenticates with the RGS on launch | PASS | `game/rgs/launch.js:17-28` host yalnız `rgs_url`'den, şema yoksa `https://` eklenir (`:22`); `game/rgs/client.js:114-117` `POST /wallet/authenticate` `{ sessionID }`; kodda sabit RGS adresi yok |
| 274 | Fails correctly with an invalid rgs_url | PASS | `rgs_url=example.com` → `https://example.com/wallet/...` başarısız olur (`client.js` `NETWORK`/`HTTP`) → `kabuk.js:1063` `olumcul` → kart "Connection problem" + açıklama + "Reload" (`ui/metin.js:65,78`); eksik `sessionID` → `kind: 'invalid'` → "This game link is not valid…" (`kabuk.js:1028`) |
| 183 | Pressing bet sends a successful play request | PASS | `kabuk.js:670-676` `rgs.play(bet(), mode)` → `client.js:119` `POST /wallet/play` `{ sessionID, amount, mode }`; tur sahnede `oynat` ile oynar; istek yeniden denenmez |
| 275 | No Stake Engine loader | PASS | `game/` içinde "stake engine / powered by / engineLoader" yalnız iki yorumda (`engine.js:2`, `ui/metin.js:185`); yükleyici AsteraBurst marka açılışı (`gorunum/skin.js:69`), replay'de de aynı kit girişi |
| 213 | Title is unique and avoids restricted terms | PASS | "Seance Scrawl" (`index.html:6`, `oyun.js:12`); Megaways/Bonanza/Gates of/Rush/Olympus vb. yok. Logo resmi (`assets/art/logo.webp`) gözle bakılmadı |
| 217 | No offensive or inappropriate content | FAIL | The Twins çocuk hayaletler (yukarıda). Diğer görsellere (Granny, Poltergeist, Madame, oda) bakılmadı |
| 253 | Distinct from existing titles | NEEDS A HUMAN | konu: konuşan tahta (talking board) + planşetin yazdığı sayı = kazanç; konuşan tahta temalı mevcut oyunlarla ad/kapak/mekanik benzerliği aranmalı |
| 242 | Uses every bet parameter from authenticate | PASS | `client.js:67-87` `minBet/maxBet/stepBet/defaultBetLevel/betLevels` okunur, `defaultBetLevel` merdivende değilse yanıt reddedilir; `money.js:102-114` merdiven yalnız `betLevels`'ten; `kabuk.js:1065-1068` açılış `defaultBetLevel`; `+/−` uçlarda kapanır (`arayuz.js` `canBetUp/Down`); serbest giriş alanı yok. `onizlemeBahisleri` yalnız yerel önizleme |
| 187 | An active round restores its bet amount | PASS | `kabuk.js:1072-1076` `round.active` ise bahis `round.amount` olur (merdivende yoksa eklenir), tur `bitir(devam…, true)` ile oynanır (`:1093-1097`), sonra bahis sıfırlanmaz |
| 219 | Supports and displays currencies correctly | PASS | `rgs/money.js:13-24` USD `$`, EUR `€`, CAD `CA$`, MXN `MX$`, JPY `¥` 0 ondalık, USDT sonra 2, BTC sonra 6, XSC/XGC; `Intl` para stili yok; para birimi `balance.currency`'den (`kabuk.js:1065`); bakiye/bahis kesik (`arayuz.js:100-103`) |
| 273 | Sub-cent payouts display correctly | PASS | `money.js:55-73` kazançlar varsayılan `exact`: 4 ondalığa kadar, sıfıra yuvarlanmaz ($0.005, $0.0015); kazanç alanı `R.payout` (RGS tutarı, `kabuk.js:635`) |
| 221 | Zero-win rounds send no end-round | PASS | `kabuk.js:692-700` end-round yalnız `r.active` iken; kayıp turda çağrı yok |
| 222 | Insufficient balance sends no play request | PASS | `kabuk.js:705-713` `karsilar(bet × costMultiplier)`: ASK/boşluk (`:730`), otomatik her tur (`:755`), Midnight onay öncesi ve onayda (`:789`, `:797`); mesaj "Balance too low for this bet." |
| 228 | Space bar places a bet | PASS | `kabuk.js:965-976` `window` keydown, `preventDefault`, açık pencere/menüde iş yapmaz, tur sırasında sonucu gösterir (slam); `disabledSpacebar` uyulur |
| 227 | Main frame doesn't scroll | PASS | `index.html:8-9` `html, body { margin:0; height:100%; overflow:hidden }`, `#wrap` `position:fixed; inset:0`; boyutlarda son bakış kişide (193-195) |
| 104 | Autoplay needs a confirmation step | PASS | `kabuk.js:943-945` otomatik düğmesi panel açar; tur sayısı seçilip "Start autoplay" basılmadan başlamaz |
| 31 | High-cost modes need confirmation | PASS | midnight (80×) FEATURES menüsünden ya da saatteki MIDNIGHT levhasından (`sahne-oyun.js:567` → `Kabuk.son.ozellik('midnight')`) yalnız onay kartını açar (`kabuk.js:786-791`): ad, açıklama, fiyat (bet × 80), sonraki bakiye; tur `onayla`'da başlar (`:793-801`). SPIRIT seçenekleri 1× |
| 107 | Sound can be turned off | AT RISK | marka açılış sesi kayıtlı sessiz ayarından önce çalabilir (yukarıda) |
| 25 | RTP and max win are stated | PASS | CSV'den: dört modun hepsi RTP %96.2500, max win 10,000×. Kurallar: "RTP 96.25% in every mode…" (`oyun.js:62`), "Max win: 10,000× the bet" (`oyun.js:46`), kit mod tablosu her satırda RTP ve 10,000× (`arayuz.js:375-382`, değerler `oyun.js:79-85`) |
| 24 | Every symbol's payout is shown | PASS | sembol tablosu yok: kazanç = yazılan cevap (× bahis). "The marks" bloğu her işaretin etkisini sayar: rakam, MOON, NO, YES ×2, SEAL ×10, GOODBYE (`oyun.js:37-43`); örnek "10.8 wins 10.8 × the bet" (`oyun.js:29`) |
| 26 | Win combinations are explained | PASS | kurallar `engine.js` ile birebir: rakam sona eklenir, ay "0." ve en çok bir ondalık, NO son işareti siler, YES bir kez ×2, SEAL ×10, Twins büyük cevabı öder (`engine.js:211-232`), Midnight NO yok ve en az iki rakam (`engine.js:78-84`, `:111-114`), 10,000×'te tur biter (`engine.js:230`) |
| 27 | Every mode has a description and cost | PASS | `index.json` 4 mod; Midnight "Midnight Sitting — 80× the bet" + ne yaptığı (`oyun.js:57-60`); üç ruh "all three are played for one bet" (`oyun.js:31-32`) ve kendi kartları; mod tablosu maliyetleri `config.gameModes`/`MODES`'tan |
| 29 | Free games and re-triggers are explained | N/A | bedava spin yok: `engine.js` olayları yalnız `ask/step/wincap/finalWin`; Midnight tek turdur ([27]'de anlatılı) |
| 235 | Every control is explained | PASS | kitin Controls bölümü 8 düğme: ASK/stop, bahis ±/seviye seçimi, otomatik, turbo, FEATURES, skip, menü, ses (`arayuz.js:361`, `metin.js:44-51,167-170`); oyunun "Controls of this game" paragrafı SPIRIT, duvar portreleri, tahtaya dokunma, boşluk, MIDNIGHT levhası, TOTAL ×, BEST (`oyun.js:31-34`). Tam ekran düğmesi yok |
| 185 | General disclaimer is present | PASS | `metin.js:52` Engine metninin bütün maddeleri, Genel sekmesinde (`arayuz.js:384`) |
| 266 | Mystery Mode chances are accurate | AT RISK | Poltergeist isabeti "1 in 2.3" (doğrusu 2.31), max win sıklıkları kesik (yukarıda) |
| 193 | Laptop 1024×576 | NEEDS A HUMAN | çalıştırılmadı; kit üç bar düzeni (`ui--orta`, `ui--port`, mini) seçiyor, sahne `yerlestir(bolge)` ile bara göre yerleşiyor |
| 195 | Popout S 400×225 / L 800×450 | NEEDS A HUMAN | çalıştırılmadı; 400×225'te portreler, saat levhası ve cevap levhası okunuyor mu bakılmalı |
| 194 | Mobile 425×812 | NEEDS A HUMAN | çalıştırılmadı; dikey düzende portreler ve MIDNIGHT levhası dokunulabilir mi |
| 223 | Double-tap zoom is disabled on mobile | PASS | `index.html:5` `width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no`; düğmelerde `touch-action: manipulation` (`arayuz.css:22`) |
| 239 | English is supported | PASS | kit metinleri `metin.js:10-92`, oyun metinleri İngilizce; eksik anahtar boş döner, ham anahtar görünmez (`metin.js:243`); kural sayıları `demo-pack.js` raporundan (her zaman yüklü, `index.html:31`) |
| 240 | Invalid languages don't break the display | PASS | `launch.js:36` listede olmayan kod → `en`; `metin.js:237` sözlüğü olmayan dil → `en`, eksik anahtar İngilizceye düşer (`:239`) |
| 77 | All text uses social wording | PASS | kit sosyal katmanı (`metin.js:149-162`, Burst `:179`) yasak kelimeleri değiştiriyor (PLAY, GET BONUS/FEATURES, Amount, Symbol wins/Win values, Base Play…); oyunun sosyal kuralları ayrı (`oyun.js:23`, "the play amount", "its own play amount", "(buy)" yok); tuval yazısı "ANSWER = × PLAY" (`sahne-oyun.js:153`), diğerleri "MIDNIGHT", "80×", ruh adları, "returns ×"; bulunan yasak kelime: yok. Boyanmış resim yazıları okunmadı |
| 78 | SC and GC currencies, no "$" | PASS | `money.js:22` XGC `10.00 GC`, XSC `10.00 SC`; kodda sabit `$` yok (yalnız `money.js` USD satırı); replay'de para birimi yoksa sosyalde XGC (`kabuk.js:312`) |
| 225 | Mode names use social wording | PASS | Granny, The Twins, Poltergeist, Midnight Sitting; kimlikler `granny/twins/poltergeist/midnight`; rozet "1 SITTING" (`oyun.js:82`) |
| 188 | The replay has no restricted words | PASS | replay kartı sosyalde "Base Play / Feature Multiplier / Total Play Worth / Final Multiplier", not "…Nothing will be played." (`metin.js:154-155`); başlık REPLAY, "Start Replay", "Play Again" |
| 171 | Replay URLs load and play the event | PASS | `client.js:136-149` yalnız `GET /bet/replay/{game}/{version}/{mode}/{event}`, cüzdan metodu yok; `kabuk.js:1036-1048` otomatik yükler, kartta Start; `spin`/FEATURES/levha replay'de çalışmaz (`kabuk.js:727,787`, `sahne-oyun.js:563`), bar düğmeleri gizli (`arayuz.css:133-134`); yükleme hatası → hata kartı (`kabuk.js:1040`) |
| 172 | Optional parameters are applied | PASS | `amount` (geçersizse 1.00, `launch.js:53`, `kabuk.js:1039`), `currency`, `lang` uygulanıyor; bahis kartta "Base Bet". Not: `launch.js:41` 5 harfli kodları (ör. TRUMP) kabul etmiyor, replay'de USD'ye düşer; `{3,5}` yapılması önerilir |
| 173 | The replay can be watched again | PASS | `kabuk.js:836` tur bitince kart "Play Again" ile yeniden açılır |
| 174 | Bet cost and multiplier are shown | PASS | `arayuz.js:320-326` altı satır baştan: Mode, Base Bet, Cost Multiplier (×80), Total Bet Cost (bet × costMultiplier), Payout Multiplier, Total Win; tutarlar yuvarlanmadan (`full`) |
| 243 | Replays work at popout S (400×225) | NEEDS A HUMAN | çalıştırılmadı; replay kartı sığdırılan kit penceresi (`ui-sheet`), 400×225'te Start düğmesi görünüyor mu bakılmalı |
| — | En çok 20 mod | PASS | `publish/index.json` 4 mod |

**Ayrıca:** dış kaynak yok (`game/` içinde `http(s)://` yalnız SVG ad alanı `skin.css` ve `pixi.min.js` içindeki belge adresleri; fontlar yerel woff2).
`game/proto.html` ve `game/proto-timeline.js` geliştirme dosyaları; pakete girmemeli. Konsol hataları ve gerçek kazançların gösterimi çalıştırılmadan denetlenemedi.

## Kişinin bakacakları

1. **[217]** `spirit-twins.webp` ve `hand-twins-*.webp` yetişkin ikizlerle değişince duvar portresi, kural kartı ve kapakta yeniden bak; Granny,
   Poltergeist ve Madame görsellerine de bir kez göz at (çocuk, kan, cinsellik yok mu).
2. **[253]** konuşan tahta/seans temalı mevcut slot ve Burst oyunlarını ara (ad, kapak, "planşetin yazdığı sayı" mekaniği).
3. **[193/195/194]** Studio oynatıcısında 1024×576, 400×225, 800×450 ve gerçek telefonda 425×812: bar, SPIRIT seçimi, MIDNIGHT levhası, cevap
   levhası okunur ve dokunulur mu; bir tur oyna.
4. **[243]** `replay=true&social=true&currency=XSC&amount=1000000&mode=midnight` replay'ini 400×225'te aç: altı satır ve Start görünür, tur oynar,
   "Play Again" çıkar.
5. **[107]** ses kapalı → sayfayı yenile → marka açılışında ses var mı (düzeltmeden sonra olmamalı); bonus (Midnight) ve büyük kazanç sesleri
   sessizde kapalı mı.

## Sonraki adım

FAIL ve AT RISK maddelerini sırayla düzeltmeyi öneriyorum: önce [217] (ikizlerin yeni sanatı), sonra [107] (`oyun.js` `sesKur` sırası), sonra
[266] (`oyun.js:48` ya da `run.js` yuvarlaması); her biri değişince ilgili madde yeniden denetlenir.
