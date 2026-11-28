# Vampire Teller (BG22) — ses olayları sözleşmesi (sahne ve animasyon ajanı için)

Durum: **27 Kasım 2026, ses ajanı.** Paket `game/assets/ses/` (manifest format 2, `brand: buns`), kaynak `ses/kaynak/istem.json`.
**Sesleri kimse dinlemedi**; yalnızca ölçüldü (`game/assets/ses/denetim/`). Dinleme sayfası `game/assets/ses/denetim/dinle.html`.
Çekim sayıları, rol ve öncelik için tek doğru kaynak `game/assets/ses/manifest.json`; aşağıdaki **adlar sabittir**.

Bağlama (kits/ses/README.md §1): `Ses.kur({ packs: [{ base: 'assets/kit/ses/' }, { base: 'assets/ses/' }], key: 'vampire-teller' })`,
`Sahne.sfx = Ses.cal` (ya da `Sahne.sfx.bagla((ad, o) => Ses.cal(ad, o))`), kabuk için `Kabuk.ses.bagla((n, o) => Ses.cal(n, o))`.
Arayüz ve kabuk sesleri (`ui_*`: tık, bahis, spin, menü, sayım `ui_count`, kademe `ui_tier`, `ui_bonus_card`, `ui_total_card`,
`ui_mystery`) markanın kitinden gelir, burada yoktur. Bonus girmeden önce `Ses.isit(['bonus_enter', 'bat_swarm', 'bonus_card', 'music:bonus'])`
(Blood Moon'da `music:hidden`).

Sütunlar: **rol** (veriyolu, oda payı, perde oynaması motorda) · **p** öncelik (1 = ilk yükleme, 2 = sık, 3 = nadir, tembel çözülür) ·
**çağrı** (önerilen seçenekler). Çekimler karışık torbayla seçilir; art arda aynı çekim çalmaz (motor).

## 1. Makara / tahta (her spin)

| Ad | Ne zaman (math/OLAYLAR.md olayı) | Rol | p | Çağrı |
|---|---|---|---:|---|
| `spin_start` | `reveal` başı, makaralar akarken (kit `tahta.js`) | reel | 1 | `Ses.cal('spin_start')` |
| `reel_stop` | her makara oturduğunda; 5 çekim, makara başına ayrı | reel | 1 | `Ses.cal('reel_stop', { pan: (reel - 2) * 0.3, semis: reel * 0.5 })` |
| `respin` | `respin` olayı, kilitsiz hücreler dönmeye başlarken | reel | 2 | `Ses.cal('respin', { semis: [0, 1, 2][3 - lives] \|\| 0 })` (son hak daha gergin) |
| `anticipation` | **döngü.** 2 ay sonrası kalan makaralar yavaşlarken (`anticipation[c]`), ya da tut-ve-çevir son hakkında (`lives` 1) | reel | 2 | `Ses.dongu('anticipation')` … `Ses.dur('anticipation', 0.15)` |
| `anticipation_end` | beklenti makarası durduğunda | land | 2 | `Ses.cal('anticipation_end')` |

## 2. İnişler (makara başına en çok bir iniş sesi; en değerli hücre)

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `land_coin` | kan sikkesi oturur (ağır ıslak düşüş + damla) | land | 1 | `Ses.cal('land_coin', { semis: v >= 5 ? 2 : 0 })` |
| `land_goblet` | altın kadeh oturur | land | 2 | `Ses.cal('land_goblet')` |
| `land_moon` | BONUS ay oturur; 2. ve 3. ay perde merdiveni | land | 2 | `Ses.cal('land_moon', { semis: [0, 3, 7, 10, 12][ayNo - 1] })`; turboda çalmaz |
| `land_blank` | sarımsak / kazık / kutsal su / ayna oturur (şaka sesi ayrı) | land | 1 | `Ses.cal('land_blank', { vol: 0.7 })` |

## 3. Boş nesne şakaları (iniş sesinden ~120 ms sonra; spin başına en çok bir şaka; turboda çalmaz)

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `garlic_react` | sarımsak parlar/zıplar | land | 2 | `Ses.cal('garlic_react')` + `bat_disgust` |
| `stake_thunk` | tahta kazık sallanıp çakılır | land | 2 | `Ses.cal('stake_thunk')` |
| `holy_pop` | kutsal su mantarı fırlar, su çalkalanır | land | 2 | `Ses.cal('holy_pop')` |
| `mirror_shine` | ayna parlar (yansıma yok şakası) | land | 2 | `Ses.cal('mirror_shine')` |

## 4. Kilit (tut-ve-çevir)

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `lock_ice` | `holdStart` ve `lock`: her kilitlenen sikkede buz halkası "çıt" (sikkeler arası ~70 ms) | land | 2 | `Ses.cal('lock_ice', { pan: (c - 2) * 0.25, semis: i * 0.5 })` |
| `frost_spread` | `holdStart`: kırağı çerçeveye yayılırken (bir kez) | land | 2 | `Ses.cal('frost_spread')` |
| `lamp_off` | `respin` sonrası `lives` azalınca, sönen damla lamba | land | 2 | `Ses.cal('lamp_off', { semis: -lives })` |
| `lamp_on` | `lock` (lambalar 3'e döner), her yanan lamba için ~90 ms arayla | land | 2 | `Ses.cal('lamp_on', { semis: i * 2 })` |

## 5. İçme ve göbek (ödeme anı, `drink`, `gobletAdd`, `fullBoard`)

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `drink_slurp` | pipet her sikkeye değip çektiğinde (5 çekim) | land | 1 | `Ses.cal('drink_slurp', { semis: Math.min(i, 6) * 0.5 })` |
| `coin_drain` | sikke kararıp söndüğünde (slurp'ün sonunda) | land | 1 | `Ses.cal('coin_drain', { vol: 0.8 })` |
| `belly_inflate` | göbek şişer (her `drink` sonunda ve her `gobletAdd`'de); grup `belly`, tek ağız | voice | 1 | `Ses.cal('belly_inflate', { semis: Math.min(belly, 12) * 0.5 })` |
| `burp` | içme bittikten sonra ara sıra (ör. 4 içmede bir ya da `win ≥ 5×`) | voice | 2 | `Ses.cal('burp')` |
| `goblet_pour` | `gobletAdd`: kadeh devrilip akış göbeğe giderken | land | 2 | `Ses.cal('goblet_pour')` |
| `tag_stamp` | göbek etiketi yeni çarpanı damgalar (`gobletAdd`, `fullBoard`, `drink` çarpımı) | multiplier | 2 | `Ses.cal('tag_stamp', { tier: belly >= 10 ? 2 : belly >= 4 ? 1 : 0 })` |
| `full_board` | `fullBoard`: tahta doldu, göbek ×2 (büyük an) | big | 3 | `Ses.cal('full_board', { tier: 3 })` |

## 6. Maskot (vampir yarasa)

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `bat_disgust` | sarımsak / kutsal su / ayna sonrası tiksinip başını çeker (`voice` grubu: tek ağız) | voice | 2 | `Ses.cal('bat_disgust')` |
| `wings_flap` | kanatları sarıp açma (boşta 6–9 sn'de bir), büyük kazançta sallanma | land | 2 | `Ses.cal('wings_flap', { vol: 0.7 })` |
| `lick` | sikke düştükten sonra dudak yalama (spin başına en çok bir) | land | 2 | `Ses.cal('lick')` |
| `bat_swarm` | bonus girişinde yarasa sürüsü ekranı geçer | big | 3 | `Ses.cal('bat_swarm', { pan: -0.3 })` |

## 7. Scatter ve bonus

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `moon_hit` | `fsTrigger`: aylar parlar (tetik) | multiplier | 2 | `Ses.cal('moon_hit', { tier: 2 })` |
| `bonus_enter` | soğuk oda kapısı buharla açılır (bonus girişi) | big | 3 | `Ses.cal('bonus_enter')` |
| `bonus_exit` | `fsEnd` sonrası kapı kapanır, kırağı çözülür | big | 3 | `Ses.cal('bonus_exit')` |
| `bonus_card` | sahnenin bonus kartı belirir (kabuğun `ui_bonus_card`'ından ayrı; ikisi üst üste çalmasın) | big | 3 | `Ses.cal('bonus_card')` |
| `mystery_card` | `mystery` sonucu açılır (Mystery Donor) | big | 3 | `Ses.cal('mystery_card')` |
| `total_card` | bonus toplamı belirir | big | 3 | `Ses.cal('total_card', { tier: 2 })` |

## 8. Kazanç

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `win_small` | içme bitti, `win < 5×` | win | 1 | `Ses.cal('win_small', { tier: 0 })` |
| `win_mid` | içme bitti, `5× ≤ win < 20×` (kasa sayımı) | win | 2 | `Ses.cal('win_mid', { tier: 1 })` |
| `bigwin_1` | büyük kazanç ≥ 20× (kabuk eşiği `big`) | big | 3 | `Ses.cal('bigwin_1', { tier: 2 })` |
| `bigwin_2` | ≥ 50× (`mega`); kademe atlarken öncekini `stop(0.15)` ile kes | big | 3 | `Ses.cal('bigwin_2', { tier: 3 })` |
| `bigwin_3` | ≥ 100× (`epic`) | big | 3 | `Ses.cal('bigwin_3', { tier: 4 })` |
| `bigwin_max` | `wincap` (5.000×) | big | 3 | `Ses.cal('bigwin_max', { tier: 4 })` |
| `count_end` | sayım bitti (sahnenin kendi sayımı; kabuk kendi `ui_count_end`'ini çalar, ikisini birlikte çağırma) | win | 2 | `Ses.cal('count_end', { tier: 1 })` |

## 9. Ortam ve müzik

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `amb_cold` | açılışta ve hep: soğuk oda uğultusu + uzak damla (döngü) | ambience | 2 | `Ses.ortam('amb_cold')` |
| `fluoro_buzz` | floresan tek titreme (boşta, 10–20 sn'de bir; ışık titremesiyle aynı an) | reel | 3 | `Ses.cal('fluoro_buzz', { vol: 0.6 })` |
| `steam_hiss` | borudan buhar püfü (boşta, bonus girişi öncesi) | land | 2 | `Ses.cal('steam_hiss', { vol: 0.7 })` |
| müzik `base` | taban oyun | music | – | `Ses.muzik('base')` |
| müzik `bonus` | Night Shift, Compound Interest, Mystery'den gelen bonuslar | music | – | `Ses.muzik('bonus')` |
| müzik `hidden` | Blood Moon (gizli bonus; kızıl ay) | music | – | `Ses.muzik('gizli')` (`gizli` = `hidden`) |

## 10. TASARIM §7 → ses eşlemesi

| Animasyon | Ses |
|---|---|
| boşta (kanat sarma, floresan titremesi) | `wings_flap`, `fluoro_buzz`, `steam_hiss`, `amb_cold` |
| spin (öne eğilme, lambalar yanar) | `spin_start` (+ `lamp_on` yalnız tut-ve-çevirde) |
| sikke düşüşü + dudak yalama | `land_coin` + `lick` |
| içme | `drink_slurp` → `coin_drain` → `belly_inflate` → (ara sıra) `burp` → `win_small` / `win_mid` |
| kadeh | `land_goblet` → `goblet_pour` → `belly_inflate` → `tag_stamp` |
| boş nesneler | `land_blank` → `garlic_react` / `stake_thunk` / `holy_pop` / `mirror_shine` → `bat_disgust` |
| tut-ve-çevir | `lock_ice` + `frost_spread` → `respin` → `lamp_off` / `lock_ice` + `lamp_on` → `full_board` |
| 2 ay beklentisi | `land_moon` → `anticipation` (döngü) → `anticipation_end` |
| bonus girişi | `moon_hit` → `steam_hiss` → `bonus_enter` + `bat_swarm` → `bonus_card` → `Ses.muzik('bonus' / 'gizli')` |
| büyük kazanç | `bigwin_1` / `_2` / `_3` / `_max` (+ `wings_flap`) |
| bonus çıkışı | `total_card` → `bonus_exit` → `Ses.muzik('base')` |

## 11. Kit / şablon adları → bu paket (27 Kasım 2026'da `game/sahne-oyun.js` hâlâ şablon)

Şablon manifestinin yer tutucu adları (`win_big`, `multiplier`, `scatter_hit`, `bonus_intro`, `bonus_outro`, `bigwin`, `tier_up`,
`max_win`, `bonus_card`/`total_card` alias'ları) pakette **yok**; çağrılırsa sessiz kalır. Sahne ajanı şu eşlemeyi kullansın:

| Şablon / kit `tahta.js` adı | Bu paket |
|---|---|
| `spin_start`, `reel_stop`, `anticipation`, `anticipation_end` | aynı adla var |
| `win` (kit `tahta.js`) | yut; ödeme anı `drink` olayında `drink_slurp` … `win_small` / `win_mid` |
| `win_big` | `win_mid` (`tier: 2`) ya da büyük kazanç `bigwin_*` |
| `multiplier` | `tag_stamp` |
| `scatter_hit` | `moon_hit` |
| `bonus_intro` / `bonus_outro` | `bonus_enter` (+ `bat_swarm`) / `bonus_exit` |
| `bigwin` (tier 2/3/4) | `bigwin_1` / `bigwin_2` / `bigwin_3`; `wincap` → `bigwin_max` |
| `drop_land`, `drop_out`, `pop`, `transform` | bu oyunda yok (tumble yok): bağlayıcıda yut |
