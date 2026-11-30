# Bonelegs (AW18) — animasyon tanımları (sahne ajanı için)

Animasyon ajanı, 26 Kasım 2026. Hepsi `studio-kit/kits/sahne/kukla.js` tanım dosyası (API: `API-kukla.md`).
**JSON'ları elle düzenleme**: kaynak `tools/*.js` üreticileri; `node game/anim/tools/uret.js` hepsini yeniden yazar,
`bash game/anim/tools/denetle.sh` yazar + denetler. Doku anahtarları `game/assets/<atlas>.json` çerçeve adlarıdır
(`sym/H2_top`, `kulube/thigh`, `fx/spark` …); oyunda atlaslar `Sahne.doku` ile yüklenince kendiliğinden çözülür.

## 1. Dosyalar

| Dosya | Ne | Kutu (tasarım birimi) | Sahnede yeri (1280×720) |
|---|---|---|---|
| `semboller/<id>.json` (14) | `L1..L5 H5 H4 H3 H2 H1 W We S X` = `engine.js` kimlikleri | 256×256 = bir hücre | hücre merkezi, `a.boyut(100, 100)` (ızgara x 390, y 92, hücre 100) |
| `maskot.json` | kulübe ön yüzü (çatı + çatı penceresinde göz, baca, karga, bacaklar, tahta zemini + kütük çerçeve) | 1280×720 | `k.view.position.set(640, 360)`, `k.boyut(1280, 720)` |
| `maskot-bonus.json` | arka yüz (fırın ağızlı çatı, fırın kapağı, Mystery kartı), bonus duruşu | aynı | aynı (ön yüzle **değiştirilir**, bkz. §3) |
| `maskot-atli.json` | arka yüz, Black Rider's Hour duruşu (çökük, ürkek) | aynı | aynı |
| `fener.json`, `fener-b.json` | kurukafa fener (b = ikinci kazık biçimi) | 160×460 | `parcalar.json → fener.yerler16x9[i].origin` + (80, 230); `boyut(160, 460)`. Önerilen: 0, 2, 3, 5 `fener`, 1, 4 `fener-b` |
| `havan.json` | uçan havan (WILD uçuşu) | 256×256 | uçuş satırında; `boyut(100, 100)` |
| `atli.json` | Kara Atlı (gizli bonus), ayın önünden geçer | 300×320 | y ≈ 207, x −150 → 1430 kayar (yalnızca x) |
| `klip-denetim.txt/.json` | denetim (semboller + maskotlar), `klip-denetim-diger.txt` (fener, havan, atlı) | | |
| `tools/` | üreticiler (`semboller.js`, `kulube.js`, `fener.js`, `diger.js`, `lib.js`, `uret.js`), `kanit/` (kanıt sayfası) | | |

Yerleşim kaynağı `art/parcalar.json` (`kulube.board`: x 390, y 92, hücre 100, `floorRect` [350, 66, 580, 548], zemin `#15101a`;
`kulube.dormer`: çatı penceresi merkezi (640, 40,5), r 28,2; `fener.yerler16x9`). Dikey (720×1280) yerleşim için maskot ölçüsü kurulmadı.

## 2. Semboller

Her sembolde `land`, `idle` (döngü), `win`, `dim` (kalır), `pop` (= havanın yakması: kor rengine döner, kömürleşip tabana çöker;
`We`'ye dönüşte çalınır). `S`, `W`, `We`, `X`'te `anticipate` (döngü). `W`'de ek `launch` (0,42 sn: çömelir, 26 birim kalkar,
kurdele sarılır → ardından `havan.json`). `We`'de ek `ignite` (0,36 sn: kor karo hücrede alttan büyür, havan geçerken).

| id | land | idle | win | kazanç hareketi |
|---|---|---|---|---|
| L1 10 | 0,32 | 7,2 | 1,10 | iki vuruşlu iniş; kazançta "0"dan turkuaz halka, ışık şeridi yukarıdan aşağı |
| L2 J | 0,34 | 5,0 | 1,22 | kanca ucundaki damla düşer, mavi halka |
| L3 Q | 0,40 | 4,6 | 1,15 | lastik gibi iniş; kazançta halkadaki göz büyür, bakar |
| L4 K | 0,34 | 4,4 | 1,05 | eğilip doğrulma + kıvılcım |
| L5 A | 0,34 | 2,2 | 1,08 | sert "tak" + titreme; kazançta üçgendeki alev taşar, tepe koru |
| H5 kaz | 0,50 | 5,6 | 1,20 | alt gaga açılır, dil titrer, tüyler düşer |
| H4 kazan | 0,44 | 3,6 | 1,28 | ağır oturur (çöker, bir an bekler); kazançta köpük taşar, buhar kafası yükselir |
| H3 yumurta | 0,46 | 4,8 | 1,30 | kabuk kalkar, ışık sütunu, altın iğne çıkar |
| H2 bebek | 0,50 | 4,2 | 1,36 | üst yarı kalkar, küçük bebek, altın bebek, tak-tak kapanır |
| H1 kedi | 0,50 | 4,4 | 1,20 | göz bebekleri açılır, ağız tıslar |
| W havan | 0,44 | 2,6 | 1,12 | tokmak iki kez döver, kıvılcım |
| We kor izi | 0,30 | 3,2 | 1,00 | yere yayılan iniş; "W"dan alev sütunu |
| S BONUS | 0,44 | 5,0 | 1,32 | eller çerçeveyi tutar, ışın patlaması, kurdele dalgalanır |
| X STOMP | 0,40 | 2,6 | 1,04 | pençe izi akkor, korlar; `fx: hut_stomp` → maskotta `stomp` |

`idle`'ı her hücrede `a.oyna('idle', { loop: true, faz: Math.random() })` ile başlat (eş zamanlı sallanmasın).

## 3. Maskot (kulübe) — durumlar ve motor olayları

Üç kukla aynı durum adlarını taşır. Bonus girişinde ön yüz (`maskot`) `bonus_enter` oynar; klibin sonunda (`fx: face_swap`,
yan görünüş karesinde) sahne `maskot`'u gizler, `maskot-bonus` (ya da Rider'da `maskot-atli`) gösterip `bonus_arrive` çalar.
Çıkış tersidir: `bonus_exit` (arka yüz) → `bonus_return` (ön yüz). İki parça da `next: 'turned'` ile yan görünüşte bekleyebilir
(başlık kartı açıkken `turned` döngüsü).

| Motor olayı / an | Çağrı | Süre |
|---|---|---|
| boşta (taban durum) | kendiliğinden `idle` (8 sn döngü: ağırlık bacaktan bacağa, sol pençe kaşır, sağ ayak iki kez vurur, baca dumanı; göz kırpar ve bakınır; karga ara sıra tüy kabartır/başını uzatır) | 8,0 |
| 20 sn işlem yok | `tepki('doze')` (tutulur) → `birak()` | 6,0 döngü |
| spin başı | `tepki('spin_start')` | 0,5 |
| her makara duruşu | `oyna('reel_stop', { ek: true })` (saçak 2 px seker, karga) | 0,28 |
| 2 BONUS görünür + sütun kaldı | `tepki('anticipate')` (tutulur; parmak ucu, titreme, göz büyür) → beklenti bitince `birak()` | 0,6 döngü |
| `mortar` (uçuş sürerken) | `tepki('mortar_L' / 'mortar_R' / 'mortar_B')` (uçuşa ters yaslanır, tutulur) | 0,8 döngü |
| havan duvardan çıkar (`exits`) | `tepki('wall_L' / 'wall_R' / 'wall_B')` (sarsılır) | 0,5 |
| fener yanar / basamak (`exits`, `ups`) | `tepki('lantern_L')` sol çit (fener 0–2), `lantern_R` sağ (3–5) | 0,6 |
| `stomp` | `tepki('stomp')`: sol ayak kalkar ve yere vurur (0,70 sn'de `fx: stomp_impact`, `board_shake`, `sfx: stomp`); `ups` fenerleri bu andan sonra | 1,3 |
| `win` küçük (< 20×) | `tepki('win_small')` | 1,0 |
| `win` büyük (≥ 20×) ve BIG/MEGA/EPIC her kademede | `tepki('win_big')` (sol-sağ-sol + iki ayakla sıçrama, bacadan kıvılcım) | 2,1 |
| kazançsız spin bitti | `tepki('lose')` (iç çeker, göz yarı kapanır) | 1,2 |
| `trigger` / `fsTrigger` | `tepki('bonus_enter')` → yüz değişimi → `bonus_arrive` | 1,9 + 1,05 |
| bonus modu duruşu | `maskot-bonus` taban durumu `idle` (parmak ucunda yerinde yürüyüş, 2,4 sn); Black Rider's Hour: `maskot-atli` `idle` (çökük, ürperir, 5 sn) | |
| Mystery kartı | `maskot-bonus`'ta `tepki('mystery_open')` (fırın kapağı açılır, kart çıkar, `next: mystery_hold`) → `tepki('mystery_close')` | 0,9 / 2,0 / 0,6 |
| `fsEnd` | `bonus_exit` (arka) → `bonus_return` (ön) | |

Bakış: `k.bak(x, y)` (sahne koordinatı, `k.view` ebeveyninde): çatı penceresindeki gözler oraya bakar (±3,5 px). Scatter inişinde
BONUS hücresine, fener yanınca o fenere, havan uçuşunda havana; `k.bak(null)` serbest gezinir.

**Tahta kulübenin İÇİNDE** (kulübe tepinince tahta da onunla oynar, ızgara okunur kalır: gövde en çok ±10 px kayar, ±1,2° eğilir):
```js
const fig = k.view.children[0], floor = k.parca('floor'), frame = k.parca('frame');
fig.addChildAt(board, fig.getChildIndex(frame));       // zemin ile kütük çerçeve arasına
// her karede (k.guncelle'den sonra): floor.updateLocalTransform(); board.setFromMatrix(floor.localTransform);
// (Pixi 8'de localTransform tembeldir: updateLocalTransform() çağrılmazsa eski/birim matris gelir ve tahta yukarı kayar)
// board içinde hücre (c, r) merkezi: (-200 + 100 c, -472 + 100 r)   (zemin pivotu = sahnede (640, 614))
```
Kanıt sayfası (`tools/kanit/kanit.js`) tam bunu yapar. `fx: board_hide` / `board_show` (dönüşte yan görünüş) anlarında tahtayı
gizle/göster; dönüş boyunca zemin `sx` ile daralır.

## 4. Fenerler

`fener.json`: taban `idle` (sönük: göz çukurunda kor nabzı, 8–12 sn'de çene "tak"). Durumlar, `v` ∈ 2 3 5 10 25 50 100 250 500:
- `light_<v>` (0,95 sn; `sfx: skull_ignite_small|mid|big`, `fx: ignite`) → `lit_<v>` (tutulur, 1,2 sn alev döngüsü)
- `step_<v>` (0,8 sn; önceki basamağın alevi kafatasına çekilir, yenisi büyür; `sfx: skull_step_up`, `fx: step_up`) → `lit_<v>`
- `flare_<v>` (1,0 sn; alev püskürür: büyük kazanç ya da ×500'de `action: max`) → `lit_<v>`
- `out` (0,8 sn; alev içine çekilir, duman) → `idle`. Ana oyunda spin başında, bonustan çıkışta.
Alev kademesi: ×2–×5 küçük turuncu (`flame_s`), ×10–×50 büyük (`flame_b`), ×100–×500 hayalet yeşili (`flame_g`); kademe içinde
boy değerle büyür. `exits/ups` kaydı: `light` → `light_<to>`, `step` → `step_<to>`, `max` → `flare_500`.
**Çarpan rakamı kodla:** kitin boyanmış rakamlarını `k.parca('plaque')`'e çocuk olarak ekle (tabela yayla sallanır, rakam onunla gider).
Kor topunun çatı penceresine uçuşu sahnenin işi (`fx/fireball`, başlangıç `k.nokta('flame_b', 0, -60)`).

## 5. Havan ve Kara Atlı

`havan.json` taban durumu `fly` (0,6 sn döngü: tokmak takırdar, kuyruk ve korlar arkada). Akış: `W.launch` → W sembolünü gizle,
havanı aynı hücreye (26 birim yukarı = 10 px) koy → satır boyunca 55 ms/hücre kaydır; geçtiği hücrede sembol `pop`, ardından `We.ignite`
→ tahtadan çıkarken `tepki('burst')` (+ maskotta `wall_*`) → kaldır. Sola uçuşta `view.scale.x = -1`.
`atli.json`: `gallop` (0,7 sn döngü), bonus başında `tepki('rear')` (şaha kalkar, yere iner, `board_shake`).

## 6. Olay adları

`sfx` adları TASARIM §7'deki adlardır: `spin_start, sym_land_high, mortar_land, mortar_flight, ember_trail, wall_burst,
skull_ignite_small/mid/big, skull_step_up, stomp, hut_stand, hut_turn, hut_sit, mystery_open, hut_idle_creak`. Sahnenin kendisinin
çalması gerekenler (klipte yok): `reel_stop`, `scatter_land_1/2/3` (kaçıncı scatter olduğunu sahne bilir), `anticipation`,
`run_win`, `cross_win`, `mult_*`, `count_*`, `bigwin_*`, `bonus_card`, `fs_spin_tick`, `retrigger`, `egg_*`, `mystery_blank`, `ui_*`.

`fx` kancaları (efekt.js yayıcıları için; `{ part }` verilen olayda konum `k.nokta(part)`): semboller `win_peak` (eylem tepe anı),
`burn`, `ring, drip, glint, sparks, embers, hiss, pop, light_column, splash, feathers, scatter_land, ray_burst, dust, board_shake {amp},
launch, flame_column, brand, hut_stomp`; maskot `claw_scratch, foot_tap {side, soft}, chimney_puff, chimney_sparks {big},
stomp_impact {side L|R|B}, board_shake {amp}, wall_burst {side}, board_hide, board_show, turn_dust, face_swap, turn_hop, card_out,
door_shut, shiver`; fener `ignite, step_up, flare {tier, value}, lantern_out, jaw_clack`; havan `ember_trail, wall_burst`.

## 7. Bilinen sınırlar (dürüst)
- Kazanç benzerliği en yüksek çift 0,73 (`We`–`X`); 0,85 sınırının altında, ama 10 çift 0,6 hedefinin üstünde (`H4`–`L5` 0,70, `H5`–`L4` 0,67, `H5`–`L5` 0,66, `H1`/`H4`/`L1`–`H5` 0,65 …; tablo `klip-denetim.txt`). İniş benzerliği en çok 0,84 (uyarı yok).
- **Toplam ekranındaki yumurtlama (TASARIM 6c-11) yazılmadı**: altın yumurta parçası atlasta yok; sahne `H3` sembolünü büyütüp kullanabilir.
- Uyuklamada panjur yok (atlas yok); gözler `sy` ile kısılır. Karga tek parça: baş çevirme yerine boy uzatma/kabarma.
- Yan görünüş (`bonus/bonus_side`) dönüşün ortasında tek ara karedir; tahta o sırada gizlenmelidir.
- Dikey 9:16 yerleşimde maskot ve fener ölçüsü denenmedi. Turbo/slam'de tepkilerin oyun saatiyle hızlandığı sahnede denenmeli.
- Kareler başsız Edge'de yazılım çizimiyle alındı; oyunun içinde, gerçek kare hızında denenmedi (sahne henüz yok).

## 8. Kanıtı yeniden üretmek
Kanıt araçları atlasları tek dosyalara bölünmüş ister (geçici, iş bitince silindi): `python game/anim/tools/doku_cikar.py` →
`game/anim/qa/doku/`. Sonra semboller: `node ../../studio-kit/kits/sahne/kanit/klip-serit.js game/anim/semboller/<id>.json win,land
game/anim/qa/serit/<id>.png --n 10 --cell 150 --doku game/anim/qa/doku --port 8620`; maskot: `node game/anim/tools/kanit/kanit-al.js all --port 8621`
(tek tarayıcı oturumu, `cdp.js` kuyruğu); sayfalar: `python game/anim/tools/kanit/sayfa.py all` → `orkestra/kanit/AW18-klipler.jpg`,
`AW18-klipler-inis.jpg`, `AW18-maskot-durumlar.jpg` (17 durum × 8 kare, 1:1, 1020×720 kırpım), `AW18-maskot-sahnede.jpg`. Ardından `game/anim/qa/`'yı sil.
