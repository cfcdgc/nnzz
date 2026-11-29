# Underdog (AW17) — animasyon tanımları: sahne ajanı için OKU

26 Kasım 2026, animasyon ajanı. Bütün hareket `kits/sahne/kukla.js` tanım dosyası olarak yazıldı; sanat gerçek kesilmiş parçalar
(`game/assets/*.webp` atlasları + `game/anim/doku/*.webp`). Tanımlar **üretilir**, elle düzenlenmez:

| Komut | Ne yazar |
|---|---|
| `node game/anim/araclar/uret-semboller.js` | `game/anim/semboller/<id>.json` (15 tanım) |
| `node game/anim/araclar/uret-maskot.js [--hs 1.15]` | `game/anim/maskot.json` (üç başlı köpek, tek kukla, üç dal) |
| `python game/anim/araclar/kirp.py` | `game/anim/doku/` (L1'in "1"/"0" kesimleri, yumuşak boyun, ışık noktası, parıltı) |
| `node <kit>/sahne/kanit/klip-denetim.js game/anim/semboller/*.json game/anim/maskot.json --out game/anim/klip-denetim.txt --json game/anim/klip-denetim.json` | analitik denetim |
| `python game/anim/araclar/sayfa.py doku <klasör>` / `katman <klasör>` + `node game/anim/araclar/kanit-varyant.js <klasör>` | kanıt şeritleri için doku klasörü ve gerçek arka plan/çerçeve katmanlı kanıt kopyaları (yalnız QA) |

## 1. Dosyalar

- `semboller/L1.json … L5.json, H1…H4.json, W.json, S.json` — motorun sembol kimlikleriyle aynı ad.
- `semboller/BONE1…BONE4.json` — kemiğin dört görsel kademesi. **Motor kimliği `B<n>`** (`B2`, `B10`, … ; Off the Leash'te `B1`–`B3` = "+n").
  `B1`–`B4` adları sanat atlasında kademe resmi olarak kullanıldığı ve motorun `B2`/`B3` jetonuyla çakıştığı için tanımlar `BONE<k>` adını taşır
  (karar: önceki ajan, bu turda korundu). Sahne eşlemesi:
  ```js
  const boneDef = n => n >= 250 ? 'BONE4' : n >= 50 ? 'BONE3' : n >= 10 ? 'BONE2' : 'BONE1';   // tok = 'B' + n
  const symDef  = tok => /^B\d+$/.test(tok) ? boneDef(+tok.slice(1)) : tok;
  ```
  Kemiğin üstündeki boyanmış rakam (×10, +2) kodla, kitin rakam atlasıyla yazılır; yeri görünmez `num` parçası: `a.nokta('num', 0, 0)`.
- `maskot.json` — köpek: gövde, kuyruk, 3 boyun, 3 baş (kafatası, alt çene, dil, 2 kulak, 2 iris, 2 göz kapağı, 2 kaş, tasma), 3 künye,
  2 pati × (pati + 4 parmak), toz, salya, Off the Leash göz ışıkları; 69 parça, 34 klip, 22 durum.
- `klip-denetim.txt/.json` — son denetim çıktısı. `araclar/` üreticiler ve kanıt betikleri. `doku/` kodla yapılmış ek dokular.

## 2. Semboller

Tanım kutusu 256 × 256 (hücre merkezi orijin, +y aşağı). Oyunda hücre 112 px: `a.boyut(112, 112)`. Doku anahtarları atlas anahtarlarıdır
(`symbols`, `symparts`, `fx` atlasları + `game/anim/doku/*.webp`); `Sahne.doku` hepsini yüklemiş olmalı, yoksa parça gri yer tutucu çizer.

| Tanım | Klipler (sn, ↻ = döngü) | Olaylar |
|---|---|---|
| L1 "10" | land 0,44 · idle 5,6↻ · win 1,06 · dim 0,2 | sfx `win_low_1`; fx `kivilcim` |
| L2 "J" | land 0,44 · idle 3,5↻ · win 1,1 · dim | sfx `win_low_2`; fx `halka` |
| L3 "Q" | land 0,46 · idle 4,4↻ · win 1,2 · dim | sfx `win_low_3`; fx `isilti` |
| L4 "K" | land 0,36 · idle 4,8↻ · win 1,16 · dim | sfx `win_low_1`; fx `kivilcim`, `toz` |
| L5 "A" | land 0,42 · idle 4↻ · win 1,2 · dim | sfx `win_low_2`; fx `isin` |
| H4 fener | land 0,48 · idle 2,2↻ · win 1,24 · dim | sfx `land_high`, `win_lantern`; fx `koz` |
| H3 lir | land 0,5 · idle 4↻ · win 1,24 · dim | sfx `land_high`, `win_lyre`; fx `nota` (5 tel) |
| H2 kese | land 0,52 · idle 3↻ · win 1,24 · dim | sfx `land_high`, `win_purse`; fx `para` |
| H1 miğfer | land 0,46 · idle 5↻ · win 1,22 · dim | sfx `land_high`, `win_helmet`; fx `kivilcim` |
| W WILD | land 0,4 · **stamp 0,5** (kemikten doğan WILD) · idle 2,6↻ · anticipate 0,6↻ · win 1,2 · dim | sfx `land_high`, `wild_stamp`, `transform`; fx `koz` |
| S BONUS | land 0,62 · idle 3,2↻ · anticipate 0,64↻ · win 1,3 · dim | sfx `land_bonus_1`; fx `isin`, `isilti` |
| BONE1 ×2–×5, +1..+3 | land 0,6 · idle 1,6↻ · anticipate 0,5↻ · win 0,92 · dim | sfx `land_bone`; fx `isirik`, `kirik` |
| BONE2 ×10–×25 | land 0,6 (tok iniş + et jölesi) · idle · anticipate 0,56↻ · win 1,04 · dim | aynı |
| BONE3 ×50–×100 | land 0,56 (tahterevalli: bir ucu, sonra öbür ucu) · idle · anticipate 0,6↻ · win 1,14 · dim | aynı |
| BONE4 ×250–×500 | land 0,66 · idle · anticipate 0,5↻ · win 1,3 · dim | sfx `bone_giant`; fx `sarsinti`, `koz`, `isirik`, `kirik` |

Kurallar ve kullanım:
- `land` makara durunca o hücrede (geçişsiz başlar). Sonra `a.oyna('idle', { loop: true, faz: Math.random() })` (tahta boştayken yaşasın).
- Kazanç izi: kazanan hücrelerde makara makara 70 ms arayla `win`; kazanmayanlarda `dim` (karanlık kalır; sonraki spinde `sifirla()`).
- `anticipate`: yalnız W, S ve kemiklerde; scatter beklentisi / kapma öncesi, döngü, `dur()` ile biter.
- **Kemikte `win` = kapılma.** `bones` olayında: başın `grab_*` durumu başlar; baş `isirik` olayını verdiğinde (bkz. §3) kemik aktörü
  `win` oynamaya başlamış olmalı: sırası **kemik `win` 0 anında başlar, köpeğin `grab_*` klibi kemiğin `isirik` olayından önce
  ~0,1 sn başlatılır** (kemikte `isirik`: BONE1 0,32 · BONE2 0,52 · BONE3 0,66 · BONE4 0,8 sn; köpekte: snarl 0,235 · chomp 0,38 · snooze 0,67 sn).
  Kemik kalkıp kaybolur, hücrede beyaz kıtır yıldızı + kırıntı; ardından o hücreye `W` konup `stamp` oynatılır (motor: kemiğin hücresi WILD).
- `sfx` olayları `Sahne.sfx(ad, veri)` kancasına gider; adlar `game/assets/ses/manifest.json` kimlikleridir. Kazanç seslerinde `veri.birKez`
  var: aynı kazanç sunumunda aynı sembolün sesi **bir kez** çalınmalı (5 hücre aynı anda kazanınca 5 kez değil).
  `land_bonus_1` adı sahnede kaçıncı BONUS olduğuna göre `land_bonus_2/3`'e çevrilmeli. `land_bone` ikinci sekmede `{ ikinci: true }` taşır.
- `fx` olayları `{ part, ... }` verir: `Sahne.Efekt` yayıcısı `a.nokta(e.data.part, 0, 0)` noktasında patlatılır. Adlar: `kivilcim, halka, isilti,
  toz, isin, koz, nota, para, isirik, kirik, sarsinti`.

## 3. Maskot (`maskot.json`)

**Konum/boyut (1280 × 720 tasarım sahnesi):** tanım kutusu 840 × 560, merkezi tasarım (640, 240). `k.view.position.set(640, 240); k.boyut(840, 560)`
→ her parça `art/parcalar.json`'daki yerinde durur (ölçek 1). Gövde x 321–959 y 8–158; başlar (dinlenmede, tepeden çeneye):
Snarl x 445–593 y 4–155 (150 px), Chomp x 559–721 y −3–164 (167 px), Snooze x 699–825 y 1–153 (151 px); patiler x 359–449 ve 831–921 y 39–150;
künyeler disk merkezi ≈ y 150–160 (makara merkezleri x 519 / 640 / 762); kuyruk kökü (954, 474) sağ sövenin arkasında.
Dikeyde: aynı tanım, sahne ölçeğiyle büyütülerek (`k.boyut(840 * s, 560 * s)`) yerleşim betiğinin dikey konumuna konur (denenmedi).

**Baş boyu kararı (karar: ajan, ölçüldü):** başlar kesilmiş boyun 1,15 katı çizilir (`--hs 1.15`) ve 5–10 px aşağı alınır: çeneler lentoya
eskisinden ~15–25 px fazla biner (çene altı y 153–168, lento 102–168), tepeden çeneye 150–165 px (eskiden 121–145). Chomp'un kafa tepesi ekranın
2 px dışında, kulak uçları birkaç px dışarıda (ekran kenarı keser). Daha büyüğü künyeyi üst sıra sembollerin üstüne iter; 1,15'te künye diski
üst sıra hücresine en çok ~10 px biner. Görsel kanıt `orkestra/kanit/AW17-maskot-sahnede.jpg`.

**Katman sırası (önemli):** `z < 0` parçalar (kuyruk −30, gövde −20, boyunlar −10…−8) çerçevenin **arkasında**, geri kalan her şey (başlar, patiler,
künyeler) çerçeve ve makaraların **önünde** olmalı. Kukla tek kap; araya nesne koyma API'si yok (`orkestra/istekler-kit.md`'ye yazıldı). Çözüm:
```js
const fig = k.view.children[0];                                         // kukla.js: view > fig > parçalar (z sırasıyla)
const ilkOn = k.rig.order.map(i => k.rig.parts[i]).find(p => p.z > 0);
fig.addChildAt(arada, fig.getChildIndex(k.parca(ilkOn.name)));         // arada = çerçeve + tahta kabı
arada.position.set(-640, -240);                                         // fig uzayı = tasarım px, orijin kutu merkezi
```
Kanıt şeritleri tam bunu (arka plan z −100, çerçeve+tahta z 0) yapan kopyayla çekildi.

**Katmanlar (kendiliğinden):** nefes 3,2 sn (her baş ayrı fazda: 0 / 0,33 / 0,62), Snarl'ın göz kırpması (katman, 2,4–5,2 sn), bakış (`look`,
merkez Chomp'un başı, kendi kendine gezinir). `k.bak(x, y)` köpeğin bulunduğu kapta koordinat ister (ör. dönen makaranın ya da imlecin yeri), `k.bak(null)` bırakır.
Kulaklar, diller, künyeler, kuyruk **yaylı**: başlar hareket edince kendiliğinden gecikip salınır; künyeye itme `k.durt('chomp_tag', 200)`.

**Durumlar (`k.tepki(ad)`) ve motor olayı eşlemesi:**

| Durum | Süre | Ne zaman (motor/sahne) | Ne yapar | Olaylar |
|---|---|---|---|---|
| `idle` (taban) | 9,6 ↻ | kendiliğinden | Snarl makaraları tarar, kaşları çatılır; Chomp iki dalga soluklanır, yutkunur, salya uzar ve damlar; Snooze'un kapakları düşer, başı çöker, ~8 sn'de irkilir; kuyruk yavaş. Ara ekler (2,5–5 sn): kulak seğirmesi, pati parmak tıkırtısı, dudak yalama, Chomp/Snooze göz kırpma, Snarl yana bakış | fx `irkilme` |
| `spin` → `reels` (tutulur) | 0,7 + 0,5 ↻ | spin başı; makaralar durunca `birak()` ya da sonraki tepki | gözler kendi makarasına iner, kulaklar dikilir (Snooze 0,2 sn geç), sonra göz bebekleri akışı izler | — |
| `grab_snarl` / `grab_chomp` / `grab_snooze` | 0,9 / 1,24 / 1,3 | `bones.grabs[i]` (baş 0/1/2), makara sırasıyla, üst üste binmeden | geri çekil → makaraya dal (çene açık) → ısır → yukarı → yutkun (tasma, künye hoplar) → künye vuruşu; Snarl tek sert hamle, Chomp dil önde + iki çiğneme, Snooze esnerken; öteki iki baş kıskanç bakar | sfx `bone_grab_<baş>`, `dog_gulp` (Snooze'da esneme `woof_snooze`); fx `isirik` {bas, part: `<baş>_mouth`} (kemik bu anda yok olur), `cigne`, `kunye` {bas, part: `<baş>_num`} (rakamı burada artır, kademe sesi `tag_up_n` sahnede) |
| `anticipate` (tutulur) | 1,2 ↻ | 2 BONUS görünür, kalan makaralar dönerken; bitince `birak()` | üç baş tahtaya eğilir, burunlar koklar (baş nabzı), Chomp salyalı, patiler sırayla parmak tıkırdatır, kuyruk hızlı | fx `koklama` {sfx: 'dog_sniff'} her turda (sahne sesi seyreltsin) |
| `bark2` | 0,95 | `win` ve en büyük `heads` = 2 (3'lü yol) | Snarl ve Chomp havlar, Snooze onlara döner | sfx `bark_snarl`, `bark_chomp` |
| `bark3` | 1,05 | `win`, `heads` = 3 (4–5'li yol) | üçü sırayla havlar, Snooze uykulu ve geç | + `bark_snooze` |
| `react_big` | 1,6 | büyük kazanç BIG / MEGA | üçü havlar, Chomp dilini savurur (baş sağa-sola), ikinci havlama turu, kuyruk hızlı | bark_*; fx `salya` |
| `react_epic` | 2,1 | EPIC / MAX | bütün köpek zıplar (−21 px), patiler lentoyu iki kez döver (toz), sonra üç baş uluma pozunda (gözler kapalı) | fx `sarsinti`, `pati`, `uluma`, `lav` (uluma sesi sahnenin `bigwin_*` sesi) |
| `bonus_trigger` | 2,22 | `trigger` | üç sesli uluma (baş yukarı, çene açık, titrek), patiler vurur, tahta sarsılır | sfx `bonus_trigger`, `chain_rattle`; fx `pati`, `sarsinti`, `zincir` |
| `miss` | 0,9 | ana oyunda dolu künye boşa gitti (kazançsız spin sonu) | Snarl homurdanıp başını çevirir (dişler), Chomp'un gözleri büyür kulakları düşer, Snooze fark etmez | sfx `tag_lost` |
| `bonus` (tutulur) | 2,4 ↻ | `fsTrigger` dinner/frenzy/bite sonrası, bonus boyunca | uyanık duruş, kulaklar dik, Chomp soluk, patiler ara ara tıkırdar, kuyruk sallanır | — |
| `leash` (tutulur) | 1,6 ↻ | `fsTrigger` kind `leash` | gözlerde beyaz-mavi ışık, kaşlar çatık, hızlı nefes, dişler görünür | — |
| `full` (tutulur) | 3,2 ↻ | `fsEnd` toplam ekranı | doymuş: diller dışarıda, Chomp mest, Snooze uyur | sfx `dog_snore` (her turda) |
| `shake_off` | 0,95 | bonustan çıkış | silkinme | sfx `chain_rattle` |
| `trick_nudge` / `trick_chew` | 2,6 / 2,4 | ≥ 12 sn giriş yoksa, sırayla; spin başlayınca `tepki('spin')` keser | Snooze uyur, Chomp yanağıyla dürter, Snooze irkilir (karar: ajan — Snarl'la Snooze arasında Chomp var) / Chomp künyesini çiğner | sfx `dog_snore`, `idle_headbutt`, `woof_snooze` / `chain_rattle` |
| `poke_snarl` / `poke_chomp` / `poke_snooze` | 0,62 | başa dokunma (ayrıca `k.bak(imleç)`) | kulak seğirir, tek "vuf" | sfx `woof_<baş>` |

**Ek klipler** (`k.oyna(ad, { ek: true })`, çalan durumun üstüne biner): `tag_snarl|tag_chomp|tag_snooze` 0,5 (künye sallanır ve vurur; fx `kunye`
— bonusta kalıcı künyelerin güncellenmesi), `tags_clear` 0,5 (ana oyun spin başında üç künye büzülüp boşalır; fx `kunye_bos`), ve idle'ın ara ekleri
(`ear_snarl, ear_chomp, tap_L, tap_R, lick_chomp, blink_chomp, blink_snooze, look_snarl`).

**Kancalar (görünmez parçalar):** `<baş>_num` künye diskinin merkezi (rakam buraya, her karede `k.nokta('<baş>_num', 0, 0)`; künye sallandıkça
döner: açı için iki nokta al), `<baş>_mouth` ağız içi (kemik buraya uçar / kaybolur), `dustL/R` pati tozu.

**Öncelik:** tepki öncelikleri 1–3 (bonus_trigger 3; grab, react_big/epic, full, shake_off 2). Aynı spinde birden çok kemik: `grab_*` durumları
sırayla kuyruğa girer (kukla kuyruğu 3; 4+ kemikte sahne bir sonrakini öncekinin `fx kunye` olayında başlatsın).

## 4. Denetim ve kanıt (bu tur)

- Analitik denetim: `klip-denetim.txt` — 15 sembol + maskot, **ihlal 0**; kazanç benzerliği en yüksek 0,78 (BONE2–BONE3), iniş benzerliği en yüksek
  0,84 (H3–W, uyarı sınırının altında). Tek uyarı: `W.stamp` 1,6 ölçekten basıldığı için komşu hücreye %30 taşar (TASARIM §6a'nın istediği damga).
- Kare şeritleri gerçek atlasla: `orkestra/kanit/AW17-klipler.jpg` (satır = sembol, kazanç 10 kare; iniş şeritleri ayrı sayfa `AW17-klipler-inis.jpg`), `AW17-maskot-durumlar.jpg`
  (22 durum × 8 kare, oyundaki gerçek boyut 1:1, gerçek arka plan + çerçeve + tahta ile), `AW17-maskot-sahnede.jpg` (1280×720 düzen, boşta ve büyük kazanç).

## 5. Bilinen sınırlar

- Göz kapağı parçası kesik sayfada gözün üst ~%60'ını örter; "kapalı" `sy 1,5`'e uzatılarak elde edildi (tam boyda bakıldı); çok yakından kapak
  kenarı hafif bombeli görünür.
- Baş makaraya en çok ~40 px dalar; alt sıralardaki kemiğe baş inmez, kemik başa uçar (kemik `win` klibi + sahne tweeni). Kemik uçuş yayı sahnenin işi.
- Boyun teleskopu ayrı uzama yapmaz (boyun çerçevenin arkasında, başın arkasında kalır); dalışta başın üstünde gövdenin tümseği görünür.
- Kuyruk kanıt şeritlerinde yok (kutu dışında); yalnız `AW17-maskot-sahnede.jpg`'de durağan karede görünür. Kuyruk sallanması analitik denetimde ölçüldü.
- Döngülü durumların olayları her turda yeniden çalışır (`full` horlaması 3,2 sn'de bir, `anticipate` koklaması 1,2 sn'de bir).
- Sahne öğeleri için ayrı kukla (zincir, ruh ışıkları, lav) bu turda yazılmadı: TASARIM §6d'deki kodla çizilecek ortam öğeleri sahne/efekt işidir.
- Denenmedi: gerçek oyun içinde (sahne henüz yok), dikey düzen, düşük kare hızı, mobil GPU; sesler kulakla.

## 6. v0.4.0 (29 Kasım 2026)

- **Semboller:** her ödeyen sembolün `win` klibinde `$root` ölçeğine eklenen bir "öne çıkma" katmanı var (`STAGE_LIGHT[id].lift`, 1,0–1,17;
  eylem anında tepe, oturmada 1'e döner). Harflerde tam harf ışık süpürmesi (`gleam`/`shine1` shimmer parçaları), genlikler büyüdü
  (TASARIM §13). Yama kaydı `qa/v040/yama_semboller.py`, `yama_semboller2.py` (denetim sınırlarına göre ikinci geçiş).
- **Maskot:** `bodyMove()` yardımcısı: gövde (boyun ve başların ebeveyni) tepkilerde çöker/kalkar/eğilir, patiler yerinde. Nefes katmanında
  gövde `y -2.2`. Yeni durum `proud` (1,1 sn, öncelik 1): göstergede çarpan damgalanınca sahne çağırır (`seritOyna`).
- Denetim: `qa/v040/klip-denetim.txt` (ihlal 0).
