# Fizz Lab — Stake Engine RGS entegrasyon planı

> 16 Ekim 2026'da resmi dokümandan çıkarıldı (stake-engine.com/docs, artık "Engine" markasıyla).
> Okunan sayfalar: RGS, Wallet endpoints, Math file format, Approval guidelines (genel, RGS
> communication, front-end communication, game replay, math verification, jurisdiction,
> general disclaimer), AI review ve AI review prompt.md içindeki 41 kontrol maddesi.
> Köşeli parantezdeki numaralar `[242]` resmi kontrol listesindeki guideline ID'leridir.

---

## 0. Önce verilmesi gereken kararlar

### 0.1 ✅ RTP %97 → gönderim engelleniyordu (16 Ekim 2026'da çözüldü: bütün modlar %96,500)
Math verification sayfasındaki **critical test**: *her modun RTP'si %96,0 ile %96,7 arasında
olmalı.* Critical test geçmeyen oyun Studio'da **gönderilemiyor bile**. Bizim bütün modlar %97,000.
(CLAUDE.md'deki "%90–98" bilgisi topluluk kaynaklıydı ve yanlış çıktı.)

- Düzeltme kolay: `math/run.js` → `TARGET_RTP` değiştir, `build-math.bat` çalıştır. Motor
  değişmez; yalnızca lookup ağırlıkları yeniden eğilir.
- Kullanıcının kararı: **%96,50**. `TARGET_RTP = 0.965` ile yeniden derlendi, `verify.js` geçti,
  book dosyaları byte byte aynı kaldı (yalnızca ağırlıklar değişti).

### 0.2 Mobil dikey düzen
Reviewer'lar 4 boyutta test ediyor [193–195]: laptop 1024×576, popout 400×225 ve 800×450,
**mobil 425×812 (dikey, dokunmatik)**. Oyun şu an sabit 1280×780 sahneyi ölçekliyor; 425 px
genişlikte her şey ~%33 boyuta küçülüyor, düğmeler parmakla kullanılamaz. Ayrı bir dikey
yerleşim gerekecek. Bu bir tasarım işi; RGS'den bağımsız yapılabilir ama onaydan önce şart.

### 0.3 Diğer matematik kontrolleri (tahmini, `publish/` tablolarından hesapladım)
Resmi formüller tam yayınlanmadığı için bunlar **tahmin**; Studio'ya yükleyince kesin değeri görürüz.

| Kontrol | Limit (2★ / 3★) | Bizde en kötü mod | Durum |
|---|---|---|---|
| RTP bandı (critical) | %96,0–96,7 | hepsi %96,5 | ✅ |
| Base std sapma ≥ 0,6 (critical) | ≥ 0,6 | base 27,2 | ✅ |
| Max ödeme ≤ 1.000.000× (critical) | — | 25.000× | ✅ |
| Max maliyet ≤ 50.000× (critical) | — | 300× | ✅ |
| Max ödeme çarpanı | 50k / 100k | 25.000× | ✅ |
| Max maliyet çarpanı | 1.000 / 5.000 | 300× | ✅ |
| Std sapma (her mod) | 50 / 60 | maliyete bölünmüş: 27 ✅ · bölünmemiş: super 617 ⚠ | birimi belirsiz |
| CVaR (bahis başına) | 700 | hunt 629 | ✅ (sınıra yakın) |
| CVaR (mutlak) | 20.000 / 50.000 | super 6.893 | ✅ |
| P(≥5.000×) | 0,010 / 0,050 | super 0,00137 | ✅ |
| P(≥25.000×) | 0,002 / 0,005 | super 6,7e-6 | ✅ |
| ETL >40× | 0,8 / 0,9 | hunt 0,713 | ✅ |
| İsabet oranı (1/50'den sık) | — | surge 1/5,65 | ✅ |

En kötü durumda yalnızca "Std Dev" sınıfı düşer (1 başarısız sınıf): 2★'da max exposure
$10M → max bahis $10M / 25.000× = $400. Bu kabul edilebilir; aksiyon gerekmiyor.

---

## 1. Resmi dokümandan çıkan ve bizi etkileyen gerçekler

**Launch URL:** `?sessionID&rgs_url&lang&currency&device&social&demo`
- `rgs_url` **şemasız çıplak host** (`rgs2.engine.io`). İstek adresi: `https://${rgs_url}/...`.
  Hiçbir yerde sabit kodlanmayacak [181].
- `device`: `desktop | mobile | tablet`. `lang` boş ya da desteklenmeyen olabilir → İngilizce [240].

**Para:** her tutar **tam sayı, 6 ondalık** (1.000.000 = 1,00), JSON number (string değil).
Debit = `amount` (base bet) × mod `costMultiplier`.

**Wallet endpoint'leri** (hepsi JSON POST, `https://{rgs_url}`):

| Endpoint | İstek | Yanıt |
|---|---|---|
| `/wallet/authenticate` | `{sessionID}` | `balance{amount,currency}`, `config{minBet,maxBet,stepBet,defaultBetLevel,betLevels[],gameModes[{mode,costMultiplier,maxBet}],user{id},jurisdiction{…}}`, `round?` (yalnızca bitmemiş tur varsa) |
| `/wallet/play` | `{amount,sessionID,mode}` | `balance`, `round{betID,amount,payout,payoutMultiplier,active,mode,state[]}` |
| `/wallet/end-round` | `{sessionID}` | `balance` |
| `/wallet/balance` | `{sessionID}` | `balance` |
| `/bet/event` | `{sessionID,event}` (≤ 32 byte string) | `{event}` |
| `GET /bet/replay/{game}/{version}/{mode}/{event}` | — (oturumsuz) | `{payoutMultiplier: float, costMultiplier: float, state}`; bilinmeyen → düz 404 |

- `round.state` = book'taki `events` dizisi. **Kazançsız tur `/play` içinde kapanır**
  (`active:false`); kazançlıda animasyon bitince `/end-round` çağrılır [221]. Aktif tur varken
  `/play` → `ERR_VAL`.
- `jurisdiction`: `socialCasino, disabledFullscreen, disabledTurbo, disabledSuperTurbo,
  disabledAutoplay, disabledSlamstop, disabledSpacebar, disabledBuyFeature, displayNetPosition,
  displayRTP, displaySessionTimer, minimumRoundDuration`.

**Hatalar:** gövde `{error, message}`.
`400 ERR_VAL` (geçersiz istek / oturum doğrulanmadı / bahis seviyesi dışı / aktif tur varken play) ·
`400 ERR_IPB` (bakiye yetersiz) · `400 ERR_GLE` (kumar limiti) · `429 ERR_ACT` (kısa süre sonra
tekrar dene) · `500 ERR_GEN` · gövdesiz: `400 Bad Request` (bozuk JSON), `423` play duraklatıldı
(bakım; balance/end-round çalışır), `429` demo IP limiti.
(Eski projedeki `ERR_IS`, `ERR_ATE`, `ERR_LOC`, `ERR_MAINTENANCE` güncel listede yok; bilinmeyen
koda genel mesaj gösterilecek.)

**Math formatı:** CSV satırları book'larla **sıraya göre** eşleşiyor (id'ye göre değil). `run.js`
zaten aynı sırayla yazıyor ama `verify.js` id ile karşılaştırıyor → sıra kontrolü eklenecek.
`payoutMultiplier` 1/100 birim, bizim motorla aynı ✅. Mod adı ≤ 32 karakter, `[A-Za-z0-9_-]` ✅.

---

## 2. Mevcut arayüzün kontrol listesine göre durumu

| ID | Gereksinim | Şu an | İş |
|---|---|---|---|
| 181/183/274 | rgs_url ile authenticate/play; geçersiz URL'de hata | sahte RGS | Faz 1–2 |
| 242 | Bahis seviyeleri RGS'den | `BETS=[.2…20]` sabit | Faz 2 |
| 187 | Aktif turda bahis = `round.amount` | yok | Faz 3 |
| 219/273 | Para birimi sembol/ondalık/konum, cent altı kazanç | `fmt` = sabit `$` + 2 ondalık | Faz 1 |
| 221 | end-round yalnızca aktif turda | yok | Faz 2 |
| 222 | Bakiye yetmezse play gönderme (space/autoplay/buy dahil) | **demo bakiyesini $1000'a dolduruyor** | Faz 2 |
| 228 | Space = spin | ✅ var | `disabledSpacebar` desteği |
| 227/223 | Kaydırma yok; çift dokunma zoom kapalı | viewport'ta `user-scalable=no` yok ❌ | Faz 5 (küçük) |
| 104 | Autoplay onay paneli | ✅ sayı seçme paneli var | `disabledAutoplay` desteği |
| 31 | >2× modlara onay ya da maliyetli açma adımı | Surge/Crit/Mystery tek tıkla açılıyor, maliyet toast'ta | ⚠ açıkça onay ekranı önerilir |
| 107 | Tek tuşla tüm ses kapanır | ✅ | kontrol |
| 25/24/26/29/266 | RTP+max win, ödeme tablosu, kurallar, free spins, Mystery oranları | ✅ (Mystery oranları report'tan, doğru) | RTP değişince otomatik |
| 27 | Her mod kurallarda açıklama + maliyetiyle | ❌ yalnızca buy menüsünde | Faz 5 |
| 235 | UI rehberi (her düğme açıklanır) | ❌ | Faz 5 |
| 185 | Genel feragat metni | ❌ | Faz 5 (resmi şablon) |
| 239/240 | İngilizce eksiksiz, bilinmeyen dil → İngilizce | ✅ (yalnızca İngilizce) | — |
| 77/78/225/188 | Social modda yasaklı kelime yok, SC/GC | "Buy Features", "BUY", "Bet", "Ante bet", "Confirm purchase", "Pays"… | Faz 5 |
| 171–174/243 | Replay modu | ❌ | Faz 4 |
| 193–195 | 4 ekran boyutu | masaüstü ✅, popout muhtemelen ✅, mobil ❌ | Karar 0.2 |
| 275 | Engine yükleyicisi gösterilmez | ✅ kendi açılışımız | — |
| — | Konsola/ağa oyun bilgisi loglanmaz | kontrol edilecek | Faz 6 |

---

## 3. Mimari

- **Framework/derleme yok, vanilla JS kalıyor.** Stake statik dosya istiyor; bizim `game/`
  klasörü zaten öyle. `index.html` 1700 satır olduğu için yeni kod **ayrı dosyalara**:

```
game/
├── index.html          (arayüz; rgsPlay/round/onSpin yeni istemciyi kullanacak)
├── engine.js           (yalnızca preview modunda gerekli)
├── demo-pack.js        (yalnızca preview modunda gerekli)
├── rgs/launch.js       URL parametreleri → {kind: preview | live | replay | invalid}
├── rgs/client.js       fetch sarmalayıcı: 15 sn timeout, credentials:'omit', hata kodu → mesaj,
│                       otomatik tekrar YOK (bahis isteği asla tekrar denenmez)
├── rgs/money.js        atomik tam sayı hesap, para birimi tablosu (resmi tablo, 49 kod),
│                       cent altı kazançlar için gerektiği kadar ondalık
├── rgs/strings.js      metin sözlüğü: en + social (yasaklı → izinli kelimeler)
└── assets/fonts/…      (yapıldı)
```

- **Üç çalışma modu**, tek arayüz:
  1. **preview**: `sessionID`/`rgs_url` yoksa. Bugünkü sahte RGS (engine.js + demo-pack).
     `play.bat` böyle açılmaya devam eder.
  2. **live**: gerçek RGS. Sonuç her zaman RGS'den, tarayıcıda motor çalışmaz.
  3. **replay**: `replay=true`. Yalnızca `GET /bet/replay`, cüzdan çağrısı yok.
- Ortak arayüz: `play(mode, amount) → {book, balance}`, `endRound()`, `saveProgress(str)`.
  preview ve live aynı arayüzü uygular, `playBook()` hiç değişmez: live'da
  `book = {payoutMultiplier: <finalWin event>, events: round.state}`.
- Para tamamen **atomik tam sayıya** geçer: kazanç = `amount × pm / 100` (pm tam sayı → kesin).
  Bugünkü `money = u/100*bet()` float hesabı kaldırılır.

---

## 4. Fazlar

### Faz 1 — Altyapı (oyun davranışı değişmez) ✅ 16 Ekim 2026
> Yapıldı: `game/rgs/{launch,money,strings,client}.js` (klasik script, `file://` ile çalışır, Node'da
> `require` edilir) + `tests/rgs.test.js` (`npm test`, 11 test). Arayüz artık `rgs.play/endRound`
> üzerinden oynuyor; preview istemcisi live ile aynı yanıt şekillerini veriyor, Faz 2'de yalnızca
> `boot()` içindeki istemci değişecek. Bütün para atomik tam sayı. Tarayıcıda USD/EUR/JPY/KWD/
> XGC/XSC, spin ve Lab Bonus satın alma, `file://` ile açılış denendi; konsol hatasız.
> `live`/`replay` linkleri şimdilik "not available" hata ekranında duruyor, bozuk link hata veriyor.
- `launch.js`, `client.js`, `money.js`, `strings.js` yazılır; `fmt()` → `money.format(atomic, currency)`.
- Preview modu da yeni para katmanını kullanır (USD, demo bakiye) → görsel regresyon yok.
- **Bitti sayılır:** preview oyun eskisi gibi oynuyor; `?currency=JPY` / `EUR` / `XSC` ile
  sahte bakiyede format doğru.

### Faz 2 — Canlı oyun ✅ 16 Ekim 2026 (sahte RGS ile test edildi; gerçek RGS Studio'da denenecek)
- Açılış: `authenticate` → bakiye, para birimi, `betLevels` (yoksa `minBet..maxBet` `stepBet`
  adımlarıyla), `defaultBetLevel`, `gameModes` (mod başına `maxBet`: o modda üst seviyeler kapanır),
  `jurisdiction` bayrakları.
- Spin: önce `bakiye ≥ amount × cost` kontrolü [222] → `/wallet/play` → `round.state`'i oynat →
  `round.active` ise `/wallet/end-round` → bakiye **yalnızca RGS yanıtından**.
  Bakiye sırası: play yanıtındaki bakiye (düşülmüş) → animasyon → end-round yanıtındaki bakiye.
- Hatalar: modal + net mesaj; `ERR_IPB` → "balance too low"; `423` → bakım; `429 ERR_ACT` →
  "try again" (oyuncu tekrar basar); ağ hatası/geçersiz `rgs_url` → oyun açılmaz, hata ekranı [274].
- Autoplay: herhangi bir hata ya da yetersiz bakiyede durur.
- Demo bakiyesi doldurma ve `BETS` dizisi live'da tamamen devre dışı.
- `minimumRoundDuration`: tur bu süreden kısa bitmez (turbo dahil).
- `disabledTurbo` / `disabledSuperTurbo` → turbo kademeleri gizlenir; `disabledAutoplay` →
  autoplay gizlenir; `disabledSpacebar` → space kapanır; `disabledBuyFeature` → buy menüsü
  gizlenir (öneri: hem satın almalar hem toggle modlar, ikisi de ayrı mod olduğu için);
  `displayRTP` → bar'da RTP; `displaySessionTimer` → oturum süresi; `displayNetPosition` →
  oturum net kazanç/kayıp.

### Faz 3 — Yarım kalan tur ✅ 16 Ekim 2026 (sahte RGS ile test edildi; gerçek RGS Studio'da denenecek)
- `authenticate` yanıtında `round` varsa: bahis = `round.amount`, mod = `round.mode` [187];
  oyun açılınca tur otomatik ya da "Continue" düğmesiyle kaldığı yerden oynar, sonra `end-round`.
- `/bet/event` kontrol noktası: her free spin başında `"fs:<n>"` (≤ 32 byte). Devamda
  `round.event`'ten sonraki spin'e atlanır; toplam kazanç ve Fizz Rail durumu baştaki event'lerden
  hesaplanıp ekrana konur (animasyonsuz).

### Faz 4 — Replay (zorunlu) ✅ 16 Ekim 2026 (sahte RGS ile test edildi; gerçek RGS Studio'da denenecek)
- `replay=true&game&version&mode&event&rgs_url[&currency&amount&lang&social]`.
- Yükleyici → `GET /bet/replay/...` → **Play** düğmesi → tam animasyonlu oynatma →
  **Play Again** [173]. Bahis kontrolleri, bakiye, buy, autoplay gizli; normal oyuna geçiş yok.
- Bet bilgisi: mod adı, `amount`, maliyet çarpanı ve **gerçek maliyet** (`amount × costMultiplier`) [174].
  `amount` yoksa ya da bozuksa çökmeden varsayılan gösterilir. (Not: kontrol 172 "bahis tutarı
  olmayan replay FAIL" diyor, yani amount varken mutlaka kullanılmalı.)
- `payoutMultiplier` burada **float** (25.0 = 25×); kazanç = `amount × payoutMultiplier`.
- 404 / ağ hatası → mesaj [171]. Popout S (400×225) içinde sığmalı [243].

### Faz 5 — Kurallar ve uyum metinleri ✅ 16 Ekim 2026 (sahte RGS ile test edildi; gerçek RGS Studio'da denenecek)
- Kurallar ekranına: **her mod** adı, açıklaması, maliyeti (index.json ile aynı) [27];
  **UI rehberi** (spin, +/−, autoplay, turbo, buy, ses, menü, özellik kapatma düğmesi) [235];
  **genel feragat metni**: resmi şablon (approval-guidelines/general-disclaimer) birebir ya da
  bütün maddeleri kapsayan eşdeğeri [185].
- `strings.js` social sözlüğü: "Buy Features" → "Features", "BUY" → "PLAY", "Bet" → "Play amount",
  "Ante bet" → başka bir ifade, "Confirm purchase" → "Confirm", "Pays" → "Wins" vb.
  `social=true` iken bütün görünür metinler buradan [77]. Mod adları (Bonus Hunt, Orb Surge,
  Critical Mass, Mystery Spin, Lab Bonus, Super Lab) yasaklı kelime içermiyor ✅ [225].
- Viewport: `maximum-scale=1,user-scalable=no` + `touch-action:manipulation` [223].
- >2× toggle'lar (Surge 5×, Crit 25×, Mystery 80×) için açarken maliyeti gösteren onay penceresi [31].
- Cent altı kazançlar: tutar 0,01'in altındaysa 6 ondalığa kadar, sondaki sıfırlar atılarak [273].
  (Min. kazancımız 0,25×; $0,01 bahiste = $0,0025 → 4 ondalık gerekir.)

### Faz 6 — Test ✅ 16 Ekim 2026 (sahte RGS ile test edildi; gerçek RGS Studio'da denenecek)
- **Yerel sahte RGS** (`tools/mock-rgs.js`, Node, bağımlılıksız): `publish/` dosyalarından
  ağırlığa göre tur seçer, yukarıdaki bütün endpoint'leri ve hata durumlarını taklit eder.
  Senaryolar (resmi reviewer testleri): bahis seviyelerinin değiştirilmesi, yarıda kesilen tur +
  yeniden yükleme, 0× turdan sonra end-round gönderilmemesi, 0 bakiye, `rgs_url=example.com`,
  play'i bloklayıp autoplay/buy'a basmak, USD/EUR/CAD/MXN/JPY/XSC/XGC, `social=true`, `lang=zz`,
  replay. Yerelde `https://` olmadığı için yalnızca `localhost`/`127.0.0.1` host'larına `http://`
  izni verilir.
- 4 ekran boyutunda ekran görüntüsü.
- Studio'ya yükleyip gerçek oturum URL'siyle deneme.
- Son olarak resmi **AI review** prompt'u (`stake-engine.com/docs-content/prompt.md`) FizzLab
  kökünde çalıştırılır; Claude Code ile çalışacak şekilde yazılmış.

### Matematik tarafı (Faz 1'den önce ya da paralel)
- ✅ Yapıldı (16 Ekim 2026): `TARGET_RTP = 0.965`, `verify.js`'e satır sırası kontrolü,
  `report.json` kontrolü `rtpRange_96_0_96_7`.

---

## 5. Studio'ya yüklenecekler

- **Math:** `publish/` (index.json + 7 CSV + 7 `.jsonl.zst`; en büyüğü 60 MB, limit 4,2 GB ✅).
- **Front end:** `game/` klasörünün içeriği (index.html köke gelir). Göreli yollar zaten kullanılıyor.
- Gönderim formu için ayrıca: 3:4 oyun kutucuğu (tile), 16:9 kapak görseli, kısa oyun açıklaması.
- Dağıtım seçimi: Only on Stake (%10 GGR) ya da network (%5 + %5). Doküman yeni stüdyolara
  "Only on Stake"i öneriyor; karar kullanıcının.

## 6. Kaynaklar
- https://stake-engine.com/docs/rgs · /docs/rgs/wallet · /docs/math/math-file-format
- https://stake-engine.com/docs/approval-guidelines (+ /rgs-communication, /front-end-communication,
  /game-replay-requirements, /math-verification, /jurisdiction-requirements, /general-disclaimer)
- https://stake-engine.com/docs/ai-review · resmi TS istemci: https://github.com/engineio/ts-client
- Approval kontrol listesinin tamamı Studio'da giriş yapınca görünüyor (studio.engine.io).
