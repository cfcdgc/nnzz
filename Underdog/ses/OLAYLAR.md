# Underdog (AW17) — ses olayları (sahne ajanı için bağlama listesi)

Bu dosya `ses/kaynak/olaylar_yaz.py` ile `game/assets/ses/manifest.json`'dan üretilir (elle düzenleme: betikteki `BIND`).
**Sesleri kimse dinlemedi**; ölçüm raporu `game/assets/ses/denetim/ses-denetim.md`, dinleme sayfası `game/assets/ses/denetim/dinle.html`.

## Bağlama
```js
Ses.kur({ packs: [{ base: 'assets/kit/ses/' },   // AW arayüz takımı (ui_*), kits/asteraworks-ui/ses kopyası
                  { base: 'assets/ses/' }],       // bu paket
          key: 'underdog' });
Sahne.sfx.bagla((ad, o) => Ses.cal(ad, o));        // klip `sfx` olayları ve tahta kancaları buradan geçer
Ses.ortam('amb_cave'); Ses.muzik('base');
```
- Olay adları İngilizce ve küçük harf; klip `sfx` olaylarında **aynı ad** kullanılır (`[0.19, "sfx", "bone_grab_snarl"]`).
- `Sahne.Tahta` çekirdeğinin kendi çağırdığı adlar pakette var: `spin_start`, `reel_stop`, `anticipation`, `anticipation_end`, `win`, `transform`.
  Çekirdeğin `drop_land`, `drop_out`, `pop` kancaları bu oyunda yok (tumble yok); paket bu adları tanımaz, motor sessiz geçer.
- Döngüler (`reel_spin`, `anticipation`) `Ses.cal` ile değil `Ses.dongu` / `Ses.dur` ile; `Sahne.sfx` bağlayıcısında bu iki adı ayır.
- Üç başın her biri kendi grubunda tek ağızdır (`head_snarl`, `head_chomp`, `head_snooze`: aynı başın yeni sesi eskisini 50 ms'de keser);
  üç baş aynı anda ses verebilir. Grup dışı köpek sesleri (`dog_gulp`, `dog_sniff`, `tag_lost`, `bonus_out`) ortak `voice` grubunda, en çok 3.
- `tier` (0–4) kazanç gövdesinin boyudur; tablodaki değeri çağrıya ver (`Ses.cal("mult_stamp", { tier: 2 })`).
- Bonusa girmeden önce: `Ses.isit(["gate_open", "bonus_dinner", "bonus_frenzy", "bonus_leash", "bonus_total", "music:bonus"])`.
- Müzik: `Ses.muzik("base")` ana oyun · `Ses.muzik("bonus")` Dinner Bell, Feeding Frenzy, One Big Bite · `Ses.muzik("gizli")` Off the Leash
  (**ayrı parça yok**, `bonus` takma adı; karar: ajan, kredi). `duck` yazan olaylar müziği kendisi kısar.
- Arayüz sesleri (`ui_*`) kitten gelir; bu pakette yok.

## Olaylar
| Olay | TASARIM §7 satırı | Ne zaman (motor olayı / animasyon olayı) | Çağrı | Rol | Öncelik | `tier` | Çekim | Süre sn | Döngü | Not |
|---|---|---|---|---|---|---|---:|---|---|---|
| `spin_start` | Spin başı | Spin düğmesi / `Sahne.Tahta` `spin_start` kancası (çekirdek kendisi çağırır) | `Ses.cal` | reel | 1 (her spin; ilk yükleme) | – | 4 | 0.32–0.44 | hayır |  |
| `reel_spin` | Makara dönüşü (döngü) | makaralar dönmeye başlayınca `Ses.dongu`, son makara durunca `Ses.dur(ad, 0.12)` | `Ses.dongu` / `Ses.dur` | reel | 1 (her spin; ilk yükleme) | – | 2 | 2.61 | evet | vol 0.7 |
| `reel_stop` | Makara duruşu | `Sahne.Tahta` `reel_stop {reel}` kancası; her makarada `semis: reel` (0..4) ver: her makara bir perde yukarı | `Ses.cal` | reel | 1 (her spin; ilk yükleme) | – | 4 | 0.20–0.33 | hayır | cap 5; gap 0.02 |
| `land_high` | Sembol inişi (yüksek) | duran makarada H1–H4 varsa makara başına en çok 1 kez (tahta olayı `indi`); turbo/slam'de çalma | `Ses.cal` | land | 2 (sık; arkadan iner) | – | 3 | 0.20–0.35 | hayır |  |
| `land_bone` | Kemik inişi | `reveal`: tahtada `B<n>` olan makara durunca, kemik başına 1 (klip `bone.land`) | `Ses.cal` | land | 2 (sık; arkadan iner) | – | 6 | 0.23–0.36 | hayır |  |
| `land_bonus_1` | BONUS inişi 1 | `reveal`: o spinde duran **1.** `S` sembolü | `Ses.cal` | win | 2 (sık; arkadan iner) | tier 1 | 3 | 0.39–0.47 | hayır | body 0.2 |
| `land_bonus_2` | BONUS inişi 2 | `reveal`: **2.** `S` (ardından beklenti başlar) | `Ses.cal` | win | 2 (sık; arkadan iner) | tier 2 | 3 | 0.39–0.54 | hayır | body 0.3 |
| `land_bonus_3` | BONUS inişi 3 | `reveal`: **3., 4., 5.** `S` (4. için `semis: 2`, 5. için `semis: 4`) | `Ses.cal` | win | 2 (sık; arkadan iner) | tier 3 | 3 | 0.45–0.68 | hayır | body 0.45 |
| `wild_stamp` | WILD basılması | `bones` olayında her `grab` sonunda hücre WILD olurken (klip `wild.stamp`); doğal WILD inişinde de | `Ses.cal` | land | 2 (sık; arkadan iner) | – | 3 | 0.20–0.34 | hayır |  |
| `transform` | WILD basılması | `Sahne.Tahta` `transform` kancası (takma ad → `wild_stamp`) | `Ses.cal` | land | 2 (sık; arkadan iner) | – | 0 |  | hayır | takma ad → `wild_stamp` |
| `bone_grab_snarl` | Kemik kapma: Snarl | `bones.grabs[i].head == 0`: ısırık anı (klip `snarl.grab`, çene kapanırken) | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.20–0.45 | hayır | group "head_snarl"; cool 0.15 |
| `bone_grab_chomp` | Kemik kapma: Chomp | `bones.grabs[i].head == 1`: yalama başında (klip `chomp.grab`) | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.85–0.91 | hayır | group "head_chomp"; cool 0.15 |
| `bone_grab_snooze` | Kemik kapma: Snooze | `bones.grabs[i].head == 2`: esneme başında (klip `snooze.grab`) | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.93–1.10 | hayır | group "head_snooze"; cool 0.15 |
| `dog_gulp` | Yutkunma | kapmadan ~220 ms sonra, baş yukarı dönünce (klip `*.gulp`); hemen ardından `tag_up_*` | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.32–0.45 | hayır | cool 0.1 |
| `tag_up_1` | Künye büyümesi | `bones.grabs[i].tag` < 10 (Off the Leash: < 4) | `Ses.cal` | multiplier | 2 (sık; arkadan iner) | kademe 1; `tier: 0` | 3 | 0.23–0.43 | hayır | tonal true; body 0.2 |
| `tag_up_2` | Künye büyümesi | künye 10–49 (Off the Leash: 4–6) | `Ses.cal` | multiplier | 2 (sık; arkadan iner) | kademe 2; `tier: 1` | 3 | 0.54–0.60 | hayır | tonal true; body 0.35 |
| `tag_up_3` | Künye büyümesi | künye 50–249 (Off the Leash: 7–9) | `Ses.cal` | multiplier | 2 (sık; arkadan iner) | kademe 3; `tier: 2` | 3 | 0.56–0.64 | hayır | tonal true; body 0.55 |
| `tag_up_4` | Künye büyümesi | künye ≥ 250 (Off the Leash: ≥ 10); müziği kısar | `Ses.cal` | multiplier | 3 (nadir; tembel çözülür) | kademe 4; `tier: 4` | 3 | 0.80–1.20 | hayır | duck [1.2,0.6]; tonal true; body 0.9 |
| `bone_giant` | Dev kemik (×250/×500) | `reveal`: `B250` / `B500` tahtaya inerken (`land_bone` yerine) | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 3` | 2 | 0.84–1.19 | hayır | duck [1.5,0.6] |
| `tag_fly` | Künyenin sayaca uçuşu | `win`: her künye kopyası şeride **vardığında** (uçuş başına 1; 90 ms arayla en çok 3) | `Ses.cal` | multiplier | 2 (sık; arkadan iner) | – | 4 | 0.23–0.39 | hayır | cap 3; body 0.1 |
| `mult_stamp` | Çarpan toplamı damgası | `win`: sonuç çarpanı şeride damgalanırken (`parts[i].mult`) | `Ses.cal` | multiplier | 2 (sık; arkadan iner) | `tier`: mult < 10 → 0, < 50 → 1, < 250 → 2, ≥ 250 → 3 | 3 | 0.26–0.56 | hayır | body 0.7 |
| `tag_lost` | Boşa giden künye | ana oyunda `bones` var, `win` yok: spin sonunda künye boşalırken (klip `*.tag_lost`) | `Ses.cal` | voice | 3 (nadir; tembel çözülür) | – | 3 | 0.39–0.59 | hayır | vol 0.8 |
| `win_low_1` | Küçük kazanç (düşükler, ortak aile) | `win.wins[i]`: `sym` L1–L5 ve `n == 3`; sembol kazanç oyunu başlarken, kazanç başına 1 | `Ses.cal` | win | 1 (her spin; ilk yükleme) | `tier: 0` | 4 | 0.23–0.36 | hayır | body 0.2 |
| `win_low_2` | Küçük kazanç (düşükler) | `sym` L1–L5 ve `n == 4` | `Ses.cal` | win | 1 (her spin; ilk yükleme) | `tier: 0` | 3 | 0.54–0.60 | hayır | body 0.3 |
| `win_low_3` | Küçük kazanç (düşükler) | `sym` L1–L5 ve `n == 5` | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier: 1` | 3 | 0.51–0.60 | hayır | body 0.45 |
| `win_lantern` | Yüksek sembol kazancı: ruh feneri | `win.wins[i].sym == H4` | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier: n - 3` | 3 | 0.47–0.69 | hayır | body 0.35 |
| `win_lyre` | Yüksek sembol kazancı: lir | `sym == H3` (tellerin çekilmesiyle) | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier: n - 3` | 3 | 0.50–0.86 | hayır | tonal true; body 0.35 |
| `win_purse` | Yüksek sembol kazancı: kese | `sym == H2` (sikkeler fışkırırken) | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier: n - 3` | 3 | 0.35–0.53 | hayır | body 0.4 |
| `win_helmet` | Yüksek sembol kazancı: miğfer | `sym == H1` ve yalnız WILD yolu (yeni diş izi açılırken) | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier: n - 3` | 4 | 0.28–0.57 | hayır | body 0.5 |
| `win_small` | Küçük kazanç (spin toplamı) | `win.spinWin` < 1× bahis: tutar şeritte belirirken | `Ses.cal` | win | 1 (her spin; ilk yükleme) | `tier: 0` | 4 | 0.41–0.54 | hayır | tonal true; body 0.25 |
| `win` | Küçük kazanç | `Sahne.Tahta` `win` kancası (takma ad → `win_small`); oyun `win_small/mid/big` çağırıyorsa bu kancayı sustur | `Ses.cal` | win | 1 (her spin; ilk yükleme) | – | 0 |  | hayır | takma ad → `win_small` |
| `win_mid` | Orta kazanç | `win.spinWin` 1×–5× | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier: 1` | 3 | 0.41–0.66 | hayır | tonal true; body 0.45 |
| `win_big` | Orta kazanç (üst) | `win.spinWin` 5×–20× (20× ve üstü `bigwin_*`); müziği kısar | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier: 2` | 3 | 0.92–1.33 | hayır | duck [1.5,0.6]; tonal true; body 0.7 |
| `bark_snarl` | Kazanç havlaması: Snarl | `win`: kazanç 2. makaradan geçiyorsa (her kazançta `heads >= 2`), klip `snarl.bark` | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.20–0.44 | hayır | group "head_snarl"; cool 0.15 |
| `bark_chomp` | Kazanç havlaması: Chomp | `win`: klip `chomp.bark` (Snarl'dan 70 ms sonra) | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.29–0.48 | hayır | group "head_chomp"; cool 0.15 |
| `bark_snooze` | Kazanç havlaması: Snooze | `win`: `heads == 3` olan kazançta, klip `snooze.bark` (150–250 ms geç) | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.28–0.53 | hayır | group "head_snooze"; cool 0.15 |
| `woof_snarl` | Dokunma "vuf"u | Snarl'a dokunma/tıklama (takma ad → `bark_snarl`, 0,7 seviye) | `Ses.cal` | voice | 3 (nadir; tembel çözülür) | – | 0 |  | hayır | takma ad → `bark_snarl`, seviye 0.7 |
| `woof_chomp` | Dokunma "vuf"u | Chomp'a dokunma (takma ad → `bark_chomp`) | `Ses.cal` | voice | 3 (nadir; tembel çözülür) | – | 0 |  | hayır | takma ad → `bark_chomp`, seviye 0.7 |
| `woof_snooze` | Dokunma "vuf"u | Snooze'a dokunma (takma ad → `bark_snooze`) | `Ses.cal` | voice | 3 (nadir; tembel çözülür) | – | 0 |  | hayır | takma ad → `bark_snooze`, seviye 0.7 |
| `count_tick` | Kazanç sayımı | tutar sayarken `const s = Ses.sayim("count_tick")`, her adımda `s.tik()` (en az 45 ms arayla); seri kendiliğinden yükselir | `Ses.sayim` | win | 1 (her spin; ilk yükleme) | – | 3 | 0.38–0.47 | hayır | series {"scale":[0,2,4,7,9],"max":24,"reset":0.7}; cap 4; gap 0.03; body 0 |
| `count_end` | Sayım bitişi | sayım bitince ya da dokunuşla atlanınca (`s.bitir()` ile birlikte) | `Ses.cal` | win | 2 (sık; arkadan iner) | `tier`: kazanç kademesi | 3 | 0.48–0.80 | hayır | body 0.5 |
| `bigwin_big` | BIG (≥ 20×) | `finalWin` / spin kazancı ≥ 20× bahis: tabela inerken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 2` | 2 | 0.98–1.04 | hayır | duck [2.5,0.6]; body 0.51 |
| `bigwin_mega` | MEGA (≥ 50×) | sayım 50×'i geçerken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 3` | 2 | 1.54–2.17 | hayır | duck [3,0.55]; body 0.51 |
| `bigwin_epic` | EPIC (≥ 100×) | sayım 100×'ü geçerken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 4` | 1 | 2.48 | hayır | duck [3.5,0.5] |
| `bigwin_max` | MAX (≥ 500× ve `wincap`) | sayım 500×'ü geçerken; `wincap` olayında da | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 4` | 1 | 3.48 | hayır | duck [4.5,0.45] |
| `anticipation` | Scatter beklentisi (döngü) | 2 `S` durmuşken kalan makaralar için: `Ses.dongu("anticipation")`; `Sahne.Tahta` `anticipation` kancasını buna bağla (ikinci çağrı yeniden başlatmaz) | `Ses.dongu` / `Ses.dur` | reel | 2 (sık; arkadan iner) | – | 2 | 2.61 | evet | duck [1,0.6] |
| `anticipation_end` | Beklenti çözülmesi | son beklentili makara durunca: `Ses.dur("anticipation", 0.08)` + bu ses (`Sahne.Tahta` `anticipation_end`); 3. `S` geldiyse `land_bonus_3` bunun üstüne çalar | `Ses.cal` | land | 2 (sık; arkadan iner) | – | 4 | 0.23–0.55 | hayır |  |
| `dog_sniff` | Scatter koklaması | 1. `S` inince Chomp, 2. `S` inince üç baş (klip `*.sniff`); beklenti boyunca 1,2 sn'de bir | `Ses.cal` | voice | 2 (sık; arkadan iner) | – | 3 | 0.42–0.60 | hayır |  |
| `bonus_trigger` | Bonus tetiklemesi | `trigger` olayı: üç baş ulurken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 3` | 2 | 1.76–2.06 | hayır | duck [3,0.5]; body 0.51 |
| `gate_open` | Kapı kanatlarının açılması | `fsTrigger`: tahta ortadan ayrılırken (geçişin başı); `Ses.muzik("bonus")` bununla başlar | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 3` | 2 | 1.95–1.97 | hayır | duck [2.5,0.5] |
| `bonus_dinner` | Bonus imzası: Dinner Bell | `fsTrigger.kind == "dinner"`: başlık kartı açılırken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 2` | 1 | 1.75 | hayır | duck [2.5,0.5]; body 0.51 |
| `bonus_frenzy` | Bonus imzası: Feeding Frenzy | `fsTrigger.kind == "frenzy"`: patiler lentoyu döverken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 3` | 1 | 1.63 | hayır | duck [2.5,0.5]; body 0.51 |
| `bonus_leash` | Bonus imzası: Off the Leash (zincirin kopması) | `fsTrigger.kind == "leash"`: zincir halkası kırılırken; `Ses.muzik("gizli")` | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 4` | 1 | 1.87 | hayır | duck [3,0.45] |
| `bonus_bite` | Bonus imzası: One Big Bite | `fsTrigger.kind == "bite"`: tek spinden önce | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 3` | 1 | 0.72 | hayır | duck [2,0.5] |
| `bonus_total` | Bonus toplam ekranı | `fsEnd`: kapı kapanıp toplam tabelası gelirken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier`: toplamın kademesi | 2 | 1.61–1.69 | hayır | duck [3,0.5]; body 0.51 |
| `bonus_out` | Bonustan çıkış (silkinme) | toplam ekranı kapanınca, köpek silkinirken; `Ses.muzik("base")` | `Ses.cal` | voice | 3 (nadir; tembel çözülür) | – | 2 | 0.71–0.76 | hayır |  |
| `add_spins` | +4 spin | `addSpins` (`add > 0`) | `Ses.cal` | win | 3 (nadir; tembel çözülür) | `tier: 1` | 2 | 0.60–0.80 | hayır | body 0.4 |
| `paw_swat` | Pati tokadı (Feeding Frenzy) | `bones.grabs[i].c == 0` ya da `4`: pati kemiği başa iterken (klip `paw.swat`) | `Ses.cal` | land | 3 (nadir; tembel çözülür) | – | 3 | 0.22–0.43 | hayır |  |
| `mystery_open` | Mystery açılışı | `mystery` olayı: sandık düşüp çekiştirilirken | `Ses.cal` | big | 3 (nadir; tembel çözülür) | `tier: 2` | 2 | 1.01–1.24 | hayır | duck [2,0.6] |
| `mystery_none` | Mystery sonuç kartı: boş | `mystery.kind == "none"`: EMPTY kartı | `Ses.cal` | win | 3 (nadir; tembel çözülür) | `tier: 0` | 2 | 0.32–0.56 | hayır | body 0.3 |
| `mystery_dinner` | Mystery sonuç kartı: Dinner Bell | `mystery.kind == "dinner"` (takma ad → `bonus_dinner`) | `Ses.cal` | big | 3 (nadir; tembel çözülür) | – | 0 |  | hayır | takma ad → `bonus_dinner` |
| `mystery_frenzy` | Mystery sonuç kartı: Feeding Frenzy | `mystery.kind == "frenzy"` (takma ad → `bonus_frenzy`) | `Ses.cal` | big | 3 (nadir; tembel çözülür) | – | 0 |  | hayır | takma ad → `bonus_frenzy` |
| `mystery_leash` | Mystery sonuç kartı: Off the Leash | `mystery.kind == "leash"` (takma ad → `bonus_leash`) | `Ses.cal` | big | 3 (nadir; tembel çözülür) | – | 0 |  | hayır | takma ad → `bonus_leash` |
| `dog_snore` | Uzun boşta numarası: horlama | ≥ 12 sn giriş yokken Snooze uyurken (klip `snooze.sleep`); spin başlayınca tutamaçla `stop(0.1)` | `Ses.cal` | voice | 3 (nadir; tembel çözülür) | – | 2 | 1.30 | hayır | group "head_snooze"; vol 0.7 |
| `idle_headbutt` | Uzun boşta numarası: kafa tokuşması | Snarl, Snooze'u kafa atıp uyandırırken (klip `snarl.headbutt`) | `Ses.cal` | land | 3 (nadir; tembel çözülür) | – | 2 | 0.37 | hayır |  |
| `chain_rattle` | Zincir | köpeğin sert hamlelerinde (kemik kapma, bonus tetikleme, silkinme) en çok 0,5 sn'de bir | `Ses.cal` | land | 2 (sık; arkadan iner) | – | 3 | 0.37–0.51 | hayır | vol 0.8 |
| `cave_drip` | Mağara damlası | ortamın üstüne rastgele 2,5–7 sn'de bir; her çalışta `semis` −3..+3 ve `pan` −0,6..0,6 | `Ses.cal` | land | 3 (nadir; tembel çözülür) | – | 3 | 0.27–0.31 | hayır | tonal true; vol 0.55; send 0.5 |
| `amb_cave` | Ortam yatağı (döngü) | oyun açılınca `Ses.ortam("amb_cave")`; bonuslarda da aynı yatak | `Ses.ortam` | ambience | 2 (sık; arkadan iner) | – | 1 | 8.00 | evet |  |

## Müzik
| Katman | Dosya | Döngü sn | BPM | Ne zaman |
|---|---|---:|---:|---|
| `base` | `music_base` | 23.48 | 92 | ana oyun (açılıştan itibaren) |
| `bonus` | `music_bonus` | 28.48 | 118 | Dinner Bell, Feeding Frenzy, One Big Bite (`gate_open` ile başlar, `bonus_out` ile biter) |
| `hidden` | takma ad → `bonus` | | | Off the Leash (`Ses.muzik("gizli")`) |

## TASARIM §7'den sapmalar (karar: ajan, gerekçe kredi tavanı 5.000)
- Kazanç havlaması kazanç seslerinden ayrıldı: `win_small/mid/big` yalnız çalgı, havlama `bark_*` ile başın klibinden gelir (tek havlama örneği her kazançta tekrar etmesin).
- Yutkunma ve künye büyümesi iki olay: `dog_gulp` + `tag_up_1..4` (kademe büyüdükçe çan büyür ve parlaklaşır; görev tarifi).
- Dokunma "vuf"ları ve Mystery'nin bonuslu üç sonuç kartı takma addır (yeni dosya yok).
- Baş başına çekimler 3 (4 değil); BIG ve MEGA 2, EPIC ve MAX 1 çekim; bonus imzaları 1 çekim; uzun boşta numaralarından "zincir çiğneme" yok.
- Gizli bonusun ayrı müziği yok (`hidden` = `bonus`).
- Ek olaylar: `chain_rattle`, `cave_drip` (ortam döngüsünün tekrarını kırmak için rastgele tek atış), `add_spins`, `bonus_bite`, `bonus_out`.
