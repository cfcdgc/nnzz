# Bonelegs (AW18) — ses olayları (sahne ajanı buna göre bağlar)

Kaynak: `game/assets/ses/manifest.json` (ses-master.py yazar; çekim sayıları ondan). Olay adları TASARIM §7 ile aynı; anim klipleri
(`game/anim/semboller/*.json`, `game/anim/tools/kulube.js`) `sfx` olaylarında bu adları kullanır. Arayüz sesleri (`ui_*`) bu pakette yok:
markanın takımı `studio-kit/kits/asteraworks-ui/ses/` kopyasından gelir (önce o paket, sonra bu paket yüklenir).

```js
Ses.kur({ packs: [{ base: 'assets/kit/ses/' }, { base: 'assets/ses/' }], key: 'bonelegs' });
Sahne.sfx = Ses.cal;            // anim kliplerindeki [t, 'sfx', ad, opts] olayları buradan çalar
Ses.ortam('ambience'); Ses.muzik('base');
```

**Kazanç kademesi (`tier`, "kazanc" yazan olaylarda `Ses.cal(ad, { tier })`):** spin kazancı / bahis < 1× → 0 · 1–5× → 1 · 5–20× → 2 ·
20–200× → 3 · ≥ 200× → 4. Kademe motorun gövde katmanını büyütür; çekim seçimini değiştirmez.

**Öncelik (`p`):** 1 = ilk yüklemede iner · 2 = arkadan iner, boşta çözülür · 3 = nadir, ilk ihtiyaçta ya da `Ses.isit` ile çözülür
(bonus girişinde `Ses.isit(['hut_stand','hut_turn','hut_sit','bonus_card','bonus_sig_turn','bonus_sig_scorch','bonus_sig_rider','bonus_outro','egg_lay','egg_crack','music:bonus'])`;
Mystery kartında `Ses.isit(['mystery_open','mystery_blank','mystery_reveal'])`; büyük kazançtan önce `bigwin_*`).

**Turbo / slam:** `turbo: false` olaylar turbo'da çalmaz (motor kendisi). Skip: `Ses.sustur` (sahne çekirdeği kendiliğinden).

## Spin ve makara

| Olay | Ne zaman (motor / animasyon olayı) | Rol | p | tier | Döngü | Çekim |
|---|---|---|---:|---|---|---:|
| `spin_start` | Spin basışı kabul edildiğinde; kulübe `spin_start` klibi (6b-1, `[0, sfx, spin_start]`). Arayüz `ui_spin` ayrıca kitten çalar. | reel | 1 | – | – | 4 |
| `reel_stop` | Her sütun durduğunda (motor `reveal` sahnelenirken, sütun başına 1; beş duruş = beş çekim). Slam stop: tek çağrı. | reel | 1 | – | – | 4 |
| `sym_land_high` | H1–H5 iniş klibi (`semboller/H*.json` içindeki `sfx` olayı). Düşükler (L1–L5) iniş sesi çalmaz; sütunun `reel_stop`u yeter. | land | 2 | – | – | 3 |
| `stomp_land` | `X` (STOMP) sembolü iner (damga inişi, 6a). | land | 2 | – | – | 3 |
| `mortar_land` | `W` (havan) iner (`semboller/W.json`). | land | 2 | – | – | 3 |
| `scatter_land_1` | Bu spinde görünen 1. `S` iner. | land | 2 | – | – | 3 |
| `scatter_land_2` | Görünen 2. `S` iner. | land | 2 | – | – | 3 |
| `scatter_land_3` | Görünen 3. `S` iner; 4. ve 5. `S` aynı olayı `semis: 2` / `semis: 4` ile çalar. | land | 2 | – | – | 3 |
| `anticipation` | **Döngü.** Yalnızca 2 `S` görünür ve duracak sütun kaldığında `Ses.dongu('anticipation')` (6b-4); sütun durunca `Ses.dur('anticipation', 0.15)`. | reel | 2 | – | evet | 1 |
| `anticipation_end` | Beklenen sütun durduğunda (çözülme), `S` gelsin gelmesin; ardından o sütunun `reel_stop`u çalmaz. | land | 2 | – | – | 3 |

## Havan, kor izi, fenerler (çarpan mekaniği)

| Olay | Ne zaman (motor / animasyon olayı) | Rol | p | tier | Döngü | Çekim |
|---|---|---|---:|---|---|---:|
| `mortar_flight` | Motor `mortar` olayı: 250 ms bekleme sonunda uçuş başlarken (`W.json`, `[.., sfx, mortar_flight]`). `dir: "B"` iki uçuş = iki çağrı. | reel | 2 | – | – | 4 |
| `ember_trail` (seri) | `mortar.cells` sırasıyla her hücre `We` olurken (55 ms/hücre). Seri: art arda çağrı her hücrede +2 yarım ton yükselir. | land | 2 | – | – | 3 |
| `wall_burst` | Havan duvardan çıkarken (kulübe `wall_L` / `wall_R` / `wall_B` klibi). | land | 2 | – | – | 3 |
| `skull_ignite_small` | `exits` / `ups` içinde `action: "light"`, `to` ×2–×5 (göz çukurunda kor). | multiplier | 2 | – | – | 3 |
| `skull_ignite_mid` | `action: "light"`, `to` ×10–×50 (gözlerden taşan alev). | multiplier | 2 | – | – | 3 |
| `skull_ignite_big` | `action: "light"`, `to` ×100–×500 (harlı / hayalet ateş); ×250 ve üstünde `vol: 1.2`. | multiplier | 2 | – | – | 3 |
| `skull_step_up` (seri) | `action: "step"` (fener bir basamak çıkar; STOMP'ta altı fener art arda) ve `action: "max"` (×500'de alevi bir kez harla). Seri: art arda her basamak +1 yarım ton; tek basamakta `semis` = yeni değerin merdiven sırası (2→0 … 500→8) önerilir. | multiplier | 2 | – | – | 4 |
| `stomp` | Motor `stomp` olayı: kulübe tepinir (kulübe `stomp` klibi 0,7 sn, `[0.7, sfx, stomp]`); büyük kazanç kademesindeki çifte tepinmede de klip kendisi çağırır. | multiplier | 2 | – | – | 4 |
| `mult_fly` | Kazanç varsa her yanan fener çatı penceresine kor topu atarken (6b-7, yay 380 ms başında). | multiplier | 2 | – | – | 3 |
| `mult_add` (seri) | Kor topu pencereye varıp toplam büyürken ("pat"). Seri: her topta +1 yarım ton. | multiplier | 2 | – | – | 4 |
| `mult_slam` | Pencereden eşiğe alev sütunu (6b-8, `base × total`): yalnızca `mult > 1` ve `win` varken, spin başına bir. | multiplier | 2 | kademe | – | 3 |
| `skull_fizzle` | Fener yandı ama `win` yok ("×N — no win", 5.6): spin sonunda bir kez. | land | 2 | – | – | 3 |
| `lantern_out` | Ana oyunda yeni spin başında yanık her fener söner (çok fenerde en çok 2 aynı anda, gerisi `delay` 0,05 ile); bonus çıkışında (`fsEnd`) fenerler sönerken. | land | 2 | – | – | 3 |

## Kazanç

| Olay | Ne zaman (motor / animasyon olayı) | Rol | p | tier | Döngü | Çekim |
|---|---|---|---:|---|---|---:|
| `run_win` (seri) | Her 3'lü dizi çizilirken (6b-6, `win.lines` sırasıyla). Seri: art arda dizilerde gam boyunca yükselir. | win | 2 | kademe | – | 5 |
| `run_win_four` | 4'lü dizi çizilirken (`run_win` yerine). | win | 2 | kademe | – | 3 |
| `run_win_five` | 5'li dizi çizilirken (`run_win` yerine). | win | 2 | kademe | – | 3 |
| `cross_win` | Satır ve sütun dizisinin kesiştiği hücrede çift parlama (hücre başına bir). | win | 2 | kademe | – | 3 |
| `sym_win_h1` | Kedi (H1) kazanç klibi (tıslama). Kazanan her yüksek sembolün kendi sesi dizi başına bir kez çalar (aynı dizideki 5 kedi = 1 çağrı). | win | 2 | kademe | – | 3 |
| `sym_win_h2` | Matruşka (H2) kazanç klibi. | win | 2 | kademe | – | 3 |
| `sym_win_h3` | Altın yumurta (H3) kazanç klibi. | win | 2 | kademe | – | 3 |
| `sym_win_h4` | Kazan (H4) kazanç klibi. | win | 2 | kademe | – | 3 |
| `sym_win_h5` | Kaz (H5) kazanç klibi. | win | 2 | kademe | – | 3 |
| `count_tick` (seri) | Kısa sayım (< 1,2 sn): her rakam basamağında `Ses.sayim('count_tick')` ile `s.tik()`. | win | 2 | – | – | 3 |
| `count_loop` | **Döngü.** Uzun sayım (≥ 1,2 sn; büyük kazanç sayımı): `Ses.dongu('count_loop')`, bitişte `Ses.dur('count_loop', 0.1)`. | win | 2 | – | evet | 1 |
| `count_end` | Sayım bittiğinde (tutar yerine oturur). | win | 2 | kademe | – | 3 |
| `bigwin_big` | Kazanç ≥ 20× (BIG başlığı düşerken). Müziği kendisi kısar (`duck`). | big | 3 | – | – | 2 |
| `bigwin_mega` | Kazanç ≥ 50× (MEGA kademesine geçerken). | big | 3 | – | – | 2 |
| `bigwin_epic` | Kazanç ≥ 200× (EPIC kademesine geçerken). | big | 3 | – | – | 1 |
| `bigwin_max` | `wincap` olayı (10.000×) ya da maks. kazanç ekranı. | big | 3 | – | – | 1 |

## Bonus ve Mystery

| Olay | Ne zaman (motor / animasyon olayı) | Rol | p | tier | Döngü | Çekim |
|---|---|---|---:|---|---|---:|
| `bonus_trigger` | Motor `trigger` olayı (scatter'ların elleri çerçeveyi tutar, 6b-9). Hemen ardından `Ses.isit([...bonus olayları, 'music:bonus'])`. | big | 3 | – | – | 2 |
| `hut_stand` | Kulübe ayağa kalkar (bonus giriş/çıkış klibi, `[0.05, sfx, hut_stand]`). | reel | 3 | – | – | 3 |
| `hut_turn` | Kulübe dört adımla 180° döner (klip `[1.3, sfx, hut_turn]`). | reel | 3 | – | – | 3 |
| `hut_sit` | Kulübe oturur (klip `[2.26, sfx, hut_sit]`). | land | 3 | – | – | 3 |
| `bonus_card` | Bonus başlık kartı belirir (`fsTrigger` sonrası, "press to continue" öncesi). | big | 3 | – | – | 2 |
| `bonus_sig_turn` | `fsTrigger.kind == "turn"` (Turn, Hut, Turn): kart açılırken imza sesi; ardından `Ses.muzik('bonus')`. | big | 3 | – | – | 1 |
| `bonus_sig_scorch` | `fsTrigger.kind == "scorch"` (Scorched Trail). | big | 3 | – | – | 1 |
| `bonus_sig_rider` | `fsTrigger.kind == "rider"` (Black Rider's Hour, gizli); ardından `Ses.muzik('gizli')` (şimdilik `bonus` takma adı). | big | 3 | – | – | 1 |
| `bonus_sig_ride` | `fsTrigger.kind == "ride"` (Wild Ride tek spin). | big | 3 | – | – | 1 |
| `fs_spin_tick` | Her `fsSpin` olayında dönüş sayacı tabelası değişirken. | reel | 2 | – | – | 3 |
| `retrigger` | `addSpins` ve `add > 0` (+4 dönüş). | win | 3 | – | – | 3 |
| `bonus_outro` | `fsEnd` (bonus biter; toplam ekranından önce). Ardından `Ses.muzik('base')`. | big | 3 | – | – | 2 |
| `egg_lay` | Toplam ekranı: kulübe gıdaklayıp altın yumurta yumurtlar (6b-12). | voice | 3 | – | – | 3 |
| `egg_crack` | Yumurta çatlar, toplam içinden çıkar (sayım bundan sonra başlar). | win | 3 | kademe | – | 3 |
| `mystery_open` | Mystery modunda ilk olay `mystery`: fırın kapağı açılır (kulübe klibi `[0.1, sfx, mystery_open]`). | reel | 3 | – | – | 3 |
| `mystery_blank` | `mystery.kind == "none"`: boş kart (sönük puf). | land | 3 | – | – | 3 |
| `mystery_reveal` | `mystery.kind` `turn` / `scorch` / `rider`: kartta bonus adı belirir. | big | 3 | – | – | 1 |

## Maskot ve ortam (sözsüz)

| Olay | Ne zaman (motor / animasyon olayı) | Rol | p | tier | Döngü | Çekim |
|---|---|---|---:|---|---|---:|
| `hut_idle_creak` | Kulübe boşta klibi (`[1.0, sfx, hut_idle_creak, {chance: 0.35}]`); turbo'da çalmaz. | reel | 2 | – | – | 5 |
| `hut_cluck` | Küçük kazanç / STOMP tepkisi (6c-5) ve spin başında %15 olasılıkla; `tavuk` grubunda tek ağız. | voice | 2 | – | – | 3 |
| `hut_squawk` | Havan duvardan çıkınca ve fener yanınca irkilme (6c-7, 6c-8); spin başına en çok bir. | voice | 2 | – | – | 3 |
| `hut_nervous` | Scatter beklentisi tepkisi (6c-9: parmak uçları), `anticipation` döngüsüyle birlikte bir kez. | voice | 2 | – | – | 2 |
| `hut_snore` | Uyuklama (20 sn işlem yok, 6c-2), uyuklama döngüsünde 6–8 sn'de bir. | voice | 3 | – | – | 2 |
| `witch_cackle` | Büyük kazanç (BIG ve üstü) başlığından 0,6 sn sonra; bonus kartında `kind` rider ise kartla birlikte. | voice | 2 | – | – | 3 |
| `witch_grumble` | "×N — no win" (`skull_fizzle` ile, %50) ve Mystery boş kartında. | voice | 2 | – | – | 2 |
| `crow_caw` | Çit kazığındaki karga baş çevirirken (6d-6, 10–14 sn'de bir; `cool` 8). | voice | 3 | – | – | 3 |
| `ambience` | **Döngü (ortam yatağı).** Oyun açılınca `Ses.ortam('ambience')`; bonusta da sürer. | ambience | 2 | – | evet | 1 |

## Müzik

| Katman | Dosya | Döngü (sn) | Ne zaman |
|---|---|---|---|
| `base` | music_base | [0.25, 34.85515] | oyun açılınca ve bonustan dönünce `Ses.muzik('base')` |
| `bonus` | music_bonus | [0.25, 28.07931] | `fsTrigger` (turn / scorch / ride) kartından sonra `Ses.muzik('bonus')` |
| `hidden` | – | bonus | Black Rider's Hour: `Ses.muzik('gizli')`; şimdilik `bonus` takma adı (ayrı parça üretilmedi) |

Beklenti müzik katmanı ve ayrı gizli bonus parçası üretilmedi (kredi); beklentiyi `anticipation` döngüsü taşır.
