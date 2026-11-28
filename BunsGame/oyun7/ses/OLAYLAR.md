# Roll Model (BG7) — ses olayları (sahne ve animasyon ajanı için)

> **Paket hazır (26 Kasım 2026, 06:40):** olay adları kesin; `ses-denetim.py` kırmızı 0, sarı 9 (NOTLAR.md "Ses"). Çekim sayısı,
> seviye ve döngü bilgisi en sondaki §6 tablosunda (manifestten). Klip `sfx` adlarının hepsi pakette var (`game/anim` tarandı).
> **Sesleri kimse dinlemedi.** Dinleme sayfası: `game/assets/ses/denetim/dinle.html`.

Paket: `game/assets/ses/` (`manifest.json` + `*.webm` + `*.mp3`). Motor: `game/ses/ses.js` (kit `studio-kit/kits/ses/` kopyası).
Arayüz sesleri (`ui_*`, 11 olay) BunsGame kitinden gelir (`assets/kit/ses/`), burada yok.

```js
Ses.kur({ packs: [{ base: 'assets/kit/ses/' }, { base: 'assets/ses/' }], key: 'roll-model' });
Sahne.sfx = Ses.cal;                 // klip içindeki { sfx: 'ad' } olayları doğrudan çalar
Ses.ortam('amb_desert'); Ses.muzik('base');
```

Olay adı = klip `sfx` adı = manifest anahtarı. TASARIM §7 satırı → olay adı eşlemesi aşağıdaki tabloların ilk sütununda.
Motor her çalışta çekimi karışık torbadan seçer, perdeyi ve seviyeyi biraz oynatır; sahne çekim numarası vermez.

## 1. Her spinde (öncelik 1: ilk yüklemede iner)

| Olay | §7 satırı | Rol | Ne zaman (motor olayı / animasyon) | Çağrı |
|---|---|---|---|---|
| `spin_start` | spin başı | reel | `reveal` başlarken, eski semboller aşağı akarken (§6b-1) | `Ses.cal('spin_start')` |
| `bug_snap` | spin başı (maskot) | land | böceğin parmak çıtlatma karesi (§6c-3) | klip `sfx`; turboda çalmaz |
| `col_stop` | sütun duruşu | land | her sütun oturduğunda (6 kez; §6b-2) | `Ses.cal('col_stop', { semis: [0,2,4,5,7,9][sutun], pan: (sutun - 2.5) / 4 })` |
| `tumble_fall` | (tumble düşüşü) | reel | `tumble`: kalanlar düşüp yeniler gelirken | `Ses.cal('tumble_fall')` |
| `land_high` | sembol inişi (yüksek) | land | inen sütunda Zar / Kokteyl / Rulo / Elmas varsa, sütun başına en çok bir kez | `Ses.cal('land_high', { vol: 0.8 })` |
| `cluster_mark` | küme vurgusu | land | `win`: küme dış hattı çizilirken (§6a zincir 1) | küme başına bir kez |
| `win_low_1` | düşük sembol kazancı | win | `win`: 10/J/Q/K/A kümesi **5–7** sembol | `Ses.cal('win_low_1', { tier: 0 })` |
| `stick` | sembol topa yapışır | multiplier (seri) | her sembol topa değdiğinde (40 ms arayla; §6a zincir 4) | `Ses.cal('stick')`: art arda çağrıda perde kendiliğinden yarım ton çıkar (12 basamak, 0,6 sn susunca baştan). İstersen `{ step: i }` |
| `count_tick` | kazanç sayımı | win (seri) | tabela rakamı sayarken, 50–90 ms'de bir | `const s = Ses.sayim('count_tick'); s.tik(); ... s.bitir()` |

## 2. Sık (öncelik 2)

| Olay | §7 satırı | Rol | Ne zaman | Çağrı |
|---|---|---|---|---|
| `slam_stop` | slam stop | land | slam: kalan sütunlar 80 ms'de inerken (tek ses; `col_stop` yerine) | `Ses.cal('slam_stop')` |
| `land_wild` | WILD inişi | land | WILD'ın "güm" karesi | klip `sfx` |
| `land_nugget` | külçe (iniş) | land | Gold Nugget'ın "tak" karesi | klip `sfx` |
| `scatter_land_1` / `_2` / `_3` | BONUS inişi 1 / 2 / 3 | land (notalı) | o `reveal`'da inen 1., 2., 3. BONUS; 4. ve 5. için `_3` + `semis: 2 / 4` | `Ses.cal('scatter_land_' + Math.min(n, 3), n > 3 ? { semis: (n - 3) * 2 } : {})` |
| `antic_loop` | scatter beklentisi | reel, **döngü** | ekranda 2 BONUS var ve dolacak sütun kaldıysa (§6b-5) | `Ses.dongu('antic_loop', { rate: 1 })`; her yeni sütunda `rate` +0,06; çözülünce `Ses.dur('antic_loop', 0.12)` |
| `antic_miss` | beklenti boşa çıktı | land | 3. BONUS gelmedi: neon şerit sönerken | ardından `bug_shrug` |
| `win_low_2` | düşük sembol kazancı | win | düşük küme **8–12** sembol | `{ tier: 1 }` |
| `win_low_3` | düşük sembol kazancı | win | düşük küme **13+** sembol | `{ tier: 2 }` |
| `win_pump` | yüksek kazanç: Benzin pompası (H4, v1.1.0) | win | Pompa kümesinin kazanç oyunu (altın fışkırır) | `{ tier: 1 }` (13+ sembolde 2) |
| `win_cactus` | yüksek kazanç: Kovboy kaktüs (H3, v1.1.0) | win | Kaktüs kümesi (şapka atar) | `{ tier: 1 }` |
| `win_caddy` | yüksek kazanç: Para rulosu (H2) | win | Rulo kümesi | `{ tier: 1 }` |
| `win_scarab` | yüksek kazanç: Elmas (H1) | win (notalı) | Elmas kümesi | `{ tier: 2 }` |
| `win_wild` | (WILD kazanç oyunu) | win | kümede WILD varsa WILD'ın kahkaha karesi; küme sesinden 120 ms sonra | `{ vol: 0.8 }` |
| `nugget_stick` | külçe yapışır | multiplier | külçe topa çarptığında (ardından boy atlama) | `{ tier: 2 }` |
| `size_up_1` | boy atlama (küçük) | multiplier | yeni boy 2–6 (×2 … ×12) | `Ses.cal('size_up_1', { semis: boy - 2, tier: boy > 4 ? 1 : 0 })` |
| `size_up_2` | boy atlama (büyük) | multiplier | yeni boy 7–10 (×20 … ×100) | `Ses.cal('size_up_2', { semis: boy - 7, tier: boy > 8 ? 3 : 2 })` |
| `size_up_3` | boy atlama (büyük) | multiplier | yeni boy 11–12 (×250, ×500); öncelik 3 | `Ses.cal('size_up_3', { semis: boy === 12 ? 2 : 0, tier: 4 })` |
| `bug_effort` | böcek itme / efor | voice | boy atlamada geri itilirken, topu şutlarken (§6c-5, 6) | klip `sfx` |
| `ball_roll_s` / `_m` / `_l` | top yuvarlanır | reel | `spinEnd`: top kirişte yuvarlanırken (0,55 sn). Boy 1–4 → `_s`, 5–8 → `_m`, 9–12 → `_l` | `Ses.cal('ball_roll_' + (boy < 5 ? 's' : boy < 9 ? 'm' : 'l'))` |
| `ball_hit` | top tabelaya çarpar | win | top tabelaya değdiği kare | `{ tier }`: ×2–×5 → 1, ×8–×20 → 2, ×35–×100 → 3, ×250+ → 4 |
| `count_end` | sayım bitişi | win | sayım son tutara vardığında | `{ tier }`: kazanç < 5× → 0, < 20× → 1, üstü → 2 |
| `ball_burst` | top dağılır | win | ana oyun: top sikkelere dağılırken (§6b-8) | — |
| `ball_new` | yeni top | win | böcek sırtından yeni topu çıkarırken (§6c-11); turboda çalmaz | klip `sfx` |
| `bug_shrug` | kazançsız spin | voice | omuz silkme (üç boş spinden birinde; §6c-7); turboda çalmaz | klip `sfx` |
| `pebble_kick` | kazançsız spin | land | çakıl tepme karesi; turboda çalmaz | klip `sfx` |
| `bug_chirp` | (boşta) | voice | boşta numaralar: gözlüğü iter, madalyonu parlatır (§6c-1, 2); turboda çalmaz | klip `sfx`, 8–12 sn'de bir |
| `bug_whistle` | (top yenileme / boşta) | voice (notalı) | topu çıkardıktan sonra ya da uzun boşta; turboda çalmaz | klip `sfx` |
| `bug_ooh` | scatter beklentisi (maskot) | voice | gözlüğünü indirip eğilirken (§6c-8) | klip `sfx` |
| `bug_cheer` | bonus tetikleme / büyük kazanç (maskot) | voice | zıplama (§6c-9), büyük kazançta topun üstünde (§6c-10) | klip `sfx` |
| `bug_tap` | böceğe dokunma | voice | oyuncu böceğe dokununca: diş "ting" + kıkırtı (§6c-12) | `Ses.cal('bug_tap')` |
| `neon_ping` | arayüz (sahne) | land | çerçeve ampulü / ok / halka dilimi yanarken; turboda çalmaz | `{ semis }` serbest |
| `sign_tick` | arayüz (sahne: tabela, levha) | land | kalan spin levhası ve tabela rakamı değişirken, Steamroller panosunda çizik | — |
| `amb_desert` | ortam | ambience, **döngü** | oyun açılınca; bonusta da kalır | `Ses.ortam('amb_desert')` |

## 3. Nadir (öncelik 3: ilk ihtiyaçta çözülür; bonustan önce `Ses.isit([...])`)

| Olay | §7 satırı | Rol | Ne zaman (motor olayı) | Not |
|---|---|---|---|---|
| `bonus_trigger` | bonus tetikleme | big | `fsTrigger`: BONUS'lar tetikleme oyununu oynarken | müziği kısar; yanında `bug_cheer` |
| `bonus_wipe` | bonus geçişi | big | top kameraya yuvarlanıp ekranı silerken (§6b-10) | — |
| `sig_night` | başlık kartı: Night Drive | big | `fsTrigger.kind === 'night'` başlık kartı açılınca | her bonusun imzası |
| `sig_suite` | başlık kartı: High Roller Suite | big | `kind === 'suite'` | — |
| `sig_mile` | başlık kartı: Golden Mile | big | `kind === 'mile'` | — |
| `sig_roll` | One Big Roll | big | `bigRoll`: perde açılıp top göründüğünde (trampet rulosu + vuruş) | — |
| `drum_roll` | One Big Roll (plaka dönerken) | reel, **döngü** | plakadaki rakam makara gibi dönerken; durunca `Ses.dur('drum_roll', 0.05)` + `size_up_2/3` | büyük kazanç sayımında da kullanılabilir |
| `mystery_open` | Mystery Ride | big | Mystery Ride alımında ilk iki BONUS indikten sonra, kalan sütunlar düşmeden | sonuç `scatter_land_*` ile duyulur |
| `steamroll` | Steamroller | win | `steamroll`: sembol panoda çizilirken | — |
| `retrigger` | yeniden tetikleme | win (notalı) | `retrigger`: "+3" levhaya uçarken | — |
| `total_screen` | toplam ekranı | big | `fsEnd`: toplam ekranı açılınca | — |
| `bonus_exit` | bonustan çıkış | big | top ekranı ters yönde silerken (§6b-15); skip'te de | — |
| `bigwin_1` | büyük kazanç 1 (ON A ROLL, ≥ 20×) | big | kademe başlığı çarpınca | müziği kısar |
| `bigwin_2` | büyük kazanç 2 (HIGH ROLLER, ≥ 60×) | big | 2. kademeye geçerken | — |
| `bigwin_3` | büyük kazanç 3 (ROLL MODEL, ≥ 200×) | big | 3. kademeye geçerken | — |
| `bigwin_max` | maks. kazanç | big | `wincap` | — |

`Ses.isit(['bonus_trigger', 'bonus_wipe', 'sig_night', 'sig_suite', 'sig_mile', 'total_screen', 'bonus_exit', 'retrigger', 'steamroll', 'music:bonus'])`
çağrısını ekranda 2 BONUS görününce ya da satın alma onayında yap.

## 4. Müzik ve ortam

| Katman | Ne zaman | Çağrı |
|---|---|---|
| `base` | ana oyun | `Ses.muzik('base')` |
| `bonus` | Night Drive, High Roller Suite | `Ses.muzik('bonus')` |
| `gizli` (= `hidden`, `bonus`'un takma adı) | Golden Mile | `Ses.muzik('gizli')` |
| One Big Roll | müzik değişmez; `Ses.kis(3, 0.35)` + `drum_roll` | — |

Büyük anlarda (`big` rolü, `size_up_2/3`) müzik kendiliğinden kısılır. Bonustan çıkınca `Ses.muzik('base')`.

## 5. Motor olayı → ses özeti (`math/EVENTS.md` sırasıyla)

| Motor olayı | Sesler |
|---|---|
| `bigRoll` | `sig_roll`, plaka dönerken `drum_roll`, durunca `size_up_2` ya da `size_up_3` |
| `reveal` | `spin_start` (+ `bug_snap`), sütun başına `col_stop` (+ `land_high` / `land_wild` / `land_nugget` / `scatter_land_n`), 2 BONUS'ta `antic_loop` (+ `bug_ooh`) → `scatter_land_3` ya da `antic_miss` |
| `win` | `cluster_mark` → küme başına `win_low_k` ya da `win_<sembol>` → sembol başına `stick` → külçe başına `nugget_stick` → boy değiştiyse `size_up_k` (+ `bug_effort`) |
| `tumble` | `tumble_fall` |
| `spinEnd` | `bug_effort` → `ball_roll_k` → `ball_hit` → `count_tick` … `count_end` → ana oyunda `ball_burst` → `ball_new` |
| (kazançsız spin) | üç spinden birinde `bug_shrug` ya da `pebble_kick` |
| `fsTrigger` | `bonus_trigger` (+ `bug_cheer`) → `bonus_wipe` → `sig_<kind>` → müzik |
| `fsSpin` | `sign_tick` (kalan spin levhası) |
| `steamroll` | `steamroll` (+ `sign_tick`) |
| `retrigger` | `retrigger` |
| `wincap` | `bigwin_max` |
| `fsEnd` | `total_screen` → devam edince `bonus_exit` → `Ses.muzik('base')` |
| `finalWin` | kazanç ≥ 20× ise `bigwin_1/2/3` (kademe kademe), `drum_roll` isteğe bağlı |

## 6. Paket özeti (manifest.json'dan, 26 Kasım 2026)

`p`: öncelik (1 ilk yükleme, 2 arkadan, 3 ilk ihtiyaçta). `db`: master hedefi (K-ağırlıklı). `tier` çağrıda verilir (§1–3 "Çağrı" sütunu); `body` > 0 olaylarda gövdeyi büyütür.

| Olay | Rol | p | Çekim | db | Döngü / seri / notalı | body | Not |
|---|---|---:|---:|---:|---|---:|---|
| `spin_start` | reel | 1 | 3 | -16.0 | — |  |  |
| `col_stop` | land | 1 | 4 | -19 | — |  |  |
| `tumble_fall` | reel | 1 | 3 | -16.0 | — |  |  |
| `land_high` | land | 1 | 3 | -19 | — |  |  |
| `cluster_mark` | land | 1 | 3 | -19 | — |  |  |
| `win_low_1` | win | 1 | 3 | -13.0 | — | 0.25 |  |
| `stick` | multiplier | 1 | 4 | -18 | seri | 0.12 |  |
| `count_tick` | win | 1 | 3 | -18 | seri | 0 |  |
| `bug_snap` | land | 1 | 3 | -19 | — |  | turboda çalmaz |
| `slam_stop` | land | 2 | 3 | -18 | — |  |  |
| `land_wild` | land | 2 | 3 | -15.0 | — |  |  |
| `land_nugget` | land | 2 | 3 | -18 | — |  |  |
| `scatter_land_1` | land | 2 | 3 | -15.0 | notalı |  |  |
| `scatter_land_2` | land | 2 | 3 | -15.0 | notalı |  |  |
| `scatter_land_3` | land | 2 | 3 | -13 | notalı |  |  |
| `win_low_2` | win | 2 | 3 | -13.0 | — | 0.35 |  |
| `win_low_3` | win | 2 | 3 | -13.0 | — | 0.45 |  |
| `win_pump` | win | 2 | 3 | -16 | — | 0.18 |  |
| `win_cactus` | win | 2 | 3 | -13.0 | — | 0.18 |  |
| `win_caddy` | win | 2 | 3 | -13.0 | — | 0.18 |  |
| `win_scarab` | win | 2 | 3 | -13.0 | notalı | 0.18 |  |
| `win_wild` | win | 2 | 3 | -13.0 | — | 0.18 |  |
| `nugget_stick` | multiplier | 2 | 3 | -13.0 | — | 0.6 |  |
| `size_up_1` | multiplier | 2 | 4 | -13.0 | — | 0.4 |  |
| `size_up_2` | multiplier | 2 | 3 | -13.0 | — | 0.8 | müziği kısar |
| `size_up_3` | multiplier | 3 | 3 | -11 | — | 1.2 | müziği kısar |
| `ball_roll_s` | reel | 2 | 3 | -16.0 | — |  |  |
| `ball_roll_m` | reel | 2 | 3 | -15 | — |  |  |
| `ball_roll_l` | reel | 3 | 3 | -14 | — |  |  |
| `ball_hit` | win | 2 | 3 | -13.0 | — | 0.7 |  |
| `count_end` | win | 2 | 3 | -15 | — | 0.4 |  |
| `ball_burst` | win | 2 | 3 | -13.0 | — | 0.3 |  |
| `ball_new` | win | 2 | 3 | -13.0 | — | 0.15 | turboda çalmaz |
| `antic_loop` | reel | 2 | 1 | -16.0 | döngü |  |  |
| `antic_miss` | land | 2 | 3 | -15.0 | — |  |  |
| `neon_ping` | land | 2 | 4 | -18 | notalı |  | turboda çalmaz |
| `sign_tick` | land | 2 | 3 | -15.0 | — |  |  |
| `pebble_kick` | land | 2 | 3 | -19 | — |  | turboda çalmaz |
| `bug_effort` | voice | 2 | 4 | -14.0 | — |  |  |
| `bug_chirp` | voice | 2 | 3 | -17 | — |  | turboda çalmaz |
| `bug_whistle` | voice | 2 | 2 | -14.0 | notalı |  | turboda çalmaz |
| `bug_shrug` | voice | 2 | 3 | -17 | — |  | turboda çalmaz |
| `bug_ooh` | voice | 2 | 2 | -14.0 | — |  |  |
| `bug_cheer` | voice | 2 | 3 | -14.0 | — |  |  |
| `bug_tap` | voice | 2 | 3 | -14.0 | — |  |  |
| `bonus_trigger` | big | 3 | 2 | -11.0 | — |  | müziği kısar |
| `bonus_wipe` | big | 3 | 1 | -12 | — |  | müziği kısar |
| `bonus_exit` | big | 3 | 2 | -13 | — | 0.3 | müziği kısar |
| `sig_night` | big | 3 | 1 | -11.0 | notalı |  |  |
| `sig_suite` | big | 3 | 1 | -11.0 | notalı |  |  |
| `sig_mile` | big | 3 | 1 | -11.0 | notalı | 0.51 |  |
| `sig_roll` | big | 3 | 1 | -11.0 | — |  |  |
| `mystery_open` | big | 3 | 2 | -11.0 | notalı | 0.4 |  |
| `steamroll` | win | 3 | 3 | -13.0 | — | 0.6 |  |
| `retrigger` | win | 3 | 3 | -13.0 | notalı | 0.18 |  |
| `total_screen` | big | 3 | 2 | -11.0 | notalı | 0.51 |  |
| `bigwin_1` | big | 3 | 2 | -11.0 | notalı |  | müziği kısar |
| `bigwin_2` | big | 3 | 2 | -11.0 | notalı | 1 | müziği kısar |
| `bigwin_3` | big | 3 | 1 | -11.0 | notalı | 1.2 | müziği kısar |
| `bigwin_max` | big | 3 | 1 | -11.0 | notalı | 1.4 | müziği kısar |
| `drum_roll` | reel | 3 | 1 | -16.0 | döngü |  |  |
| `amb_desert` | ambience | 2 | 1 | -24.0 | döngü |  |  |

Müzik: `base` dosya `music_base`, döngü 0.25–40.45 sn · `bonus` dosya `music_bonus`, döngü 0.25–26.92 sn · `hidden` takma ad → `bonus`


**v1.1.0 (27 Kasım 2026):** yüksek semboller değişti; `win_dice/win_cocktail/win_bankroll/win_diamond` yerine `win_pump` (pompa), `win_cactus` (kaktüs), `win_caddy` (Cadillac), `win_scarab` (yakut skarabe), her biri 3 çekim (ElevenLabs 180 kredi). Kulakla dinlenmedi.
