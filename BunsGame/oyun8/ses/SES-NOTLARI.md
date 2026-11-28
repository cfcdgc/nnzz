## Ses (27 Kasım 2026, ses ajanı) — birleştiren ajan NOTLAR.md'ye taşır

**Sesleri kimse dinlemedi**; yalnızca ölçüldü. Dinleme sayfası `game/assets/ses/denetim/dinle.html`. Olay sözleşmesi `ses/OLAYLAR.md`
(adlar sabit; §11'de şablon adları → bu paket eşlemesi: `game/sahne-oyun.js` hâlâ şablonun `scatter_hit`, `multiplier`, `bigwin`,
`bonus_intro` adlarını çağırıyor, bunlar pakette yok).

### Durum
- Paket `game/assets/ses/` (manifest format 2, `brand: buns`, `pack: vampire-teller`): **44 olay, 122 çekim + 3 müzik**
  (`base`, `bonus`, `hidden` ayrı parçalar). mp3 2.066 KB + webm 1.701 KB (≈ 3,8 MB, iki biçim).
  Şablonun yer tutucu manifesti ve bütün `alias` satırları gitti (manifestte `alias` yok).
- `python <kits>/ses/araclar/ses-denetim.py game/assets/ses`: **SARI, kırmızı 0, sarı 19** (`game/assets/ses/denetim/ses-denetim.md`).
  `node tools/ses-denetim.js`: oyun paketi sarı (kod 0), arayüz paketi sarı (kod 0, kitin kendi 7 sarısı) → `qa/ses/ozet.json`.
- Kazanç ve büyük an seslerinde gövde (150–300 Hz payı, mp3): `win_small` %5–7, `win_mid` %7–31, `count_end` %5–14, `tag_stamp` %6–22,
  `full_board` %27–49, `bigwin_1..max` %6–9, `moon_hit` %5–79, kartlar %5–60; hepsi ≥ %4 (master gövde katmanı ekledi). Motor ayrıca
  `tier` ile gövde ekler.
- Kredi: **3.217 / 4.200** (defter `tools/ses-harcama.jsonl`): ilk efekt turu 1.374 (123 çekim), üç müzik 1.500, yeniden üretim
  196 + 68 + 34 + 5 + 40 (anticipation). Hesap: başta 8.896, sonda 3.989 kalan (paylaşımlı; aradaki farkın bir kısmı başka oturumlar).
- Eleme: 166 efekt üretiminde master kapısı 77 ret verdi (bazı çekimler birden çok kez; nedenler: 32 marka dışı/tiz/saf ton,
  23 sivri tek tık, 20 sessiz, 2 yalnız 150 Hz altı). 30 çekim `ham/ret/`'ten geri alınıp pakete girdi (aşağıda), 43 yeni üretim yeni
  istem cümleleriyle yapıldı; elle budanan 2 (`respin_2`, eski `anticipation`). `ham/ret/`'te 44 dosya.

### Kararlar
- karar: ajan (ses) — sivri ama temiz tek tık çekimleri (oyun6 yöntemi) çöpe gitmedi: olayın master hedefi kısıldı, çekim `ham/ret/`'ten
  geri alındı. Hedefler: `lock_ice` −21, `lamp_off` / `lamp_on` −21, `tag_stamp` −19, `stake_thunk` −19, `holy_pop` −19, `mirror_shine` −19,
  `respin` −19, `frost_spread` −17, `wings_flap` −17, `land_coin` −16, `count_end` −14, `bonus_card` −14, `total_card` −13, `bat_swarm` −13;
  ayrıca bilerek kısık: `anticipation` −25 (+ duck), `amb_cold` −30, `fluoro_buzz` −24, `steam_hiss` −20, `land_blank` −19, `lick` −19,
  `coin_drain` −18. Sahne bunu `vol` ile düzeltmesin.
- karar: ajan (ses) — doğası parlak olan olaylarda marka kapısı gevşetildi (istem.json `character`): `lamp_off`/`lamp_on` merkez ≤ 8 kHz,
  `fluoro_buzz` ≤ 11 kHz, `mirror_shine` ≤ 10 kHz / 8 kHz üstü ≤ %70, `bat_disgust` ≤ 6,5 kHz, `moon_hit` ≤ 7,5 kHz, `bigwin_1` 8 kHz
  üstü ≤ %60, `bat_swarm` 150 Hz altı ≤ %70, `holy_pop` saf ton ≤ %93 (mantar pop'u tınlar).
- karar: ajan (ses) — rol seçimi: vuruşla başlayanlar `reel`/`land` (master vuruşa kırpar); göbek şişmesi `voice` rolünde ama kendi
  grubunda (`belly`, tek ağız; yarasanın ağzı `voice` grubuyla çakışmasın), istem soneki yazılı (`raw`); `tag_stamp`, `moon_hit`
  `multiplier` (gövdeli); kartlar, `full_board`, `bat_swarm`, büyük kazançlar `big` (seyrek, müziği kısar).
- karar: ajan (ses) — sözleşmede 2 çekim yazan `frost_spread`, `lick`, `anticipation_end` 3 çekim üretildi (`land` rolü sık sayılır,
  3'ün altı denetimde kırmızı). Seyrek `big` olaylar 2 (`bigwin_2`, `bigwin_3`, `bigwin_max` 1) çekimde kaldı (denetim sık saymıyor).
- karar: ajan (ses) — `respin` 4 yerine **3 çekim**: 2. çekim 0,09 sn'lik sivri tık, −4,2 dB, olayda üç sarı veriyordu; budandı
  (`ham/ret/respin_2__pruned.mp3`), istemde `n: 3`.
- karar: ajan (ses) — `anticipation` 1. çekimi (kalp atışı) enerjisinin %100'ü 300 Hz altındaydı (telefonda duyulmaz; kontrol sayfasında
  görüldü); keman tremolosu + saat tıkırtısı istemiyle yeniden üretildi (300–2k %90).
- karar: ajan (ses) — sayım tıkı (`count_tick`) üretilmedi: sözleşmede yok, kabuk sayımı kitin `ui_count` sesiyle yapıyor.
- Müzik döngüleri master'ın bulduğu tam ölçülerden: base 10 ölçü **24,0 sn** (100 BPM, istenen 38 sn), bonus 12 ölçü 22,5 sn
  (128 BPM), hidden 12 ölçü 21,1 sn (136,7 BPM). Döngüler kısa: master en iyi dikiş benzerliğini (0,87 / 0,80 / 0,81) seçti; tekrar
  hissi verebilir, kulakla bakılmadı. `music.hidden` ayrı parça (Blood Moon: org, timpani, tremolo yaylılar, D minör).

### Denetimin sarıları (19; kırmızı yok)
- Benzerlik 0,95–0,96 (kırmızı eşik 0,97): `reel_stop_2`/`_3` 0,960, `anticipation_end`/`_3` 0,958, `stake_thunk`/`_3` 0,953.
- Seviye: `land_coin_2` hedefin 4,0 dB, `land_blank_2` 5,4 dB altında; `land_blank`, `stake_thunk`, `holy_pop`, `lamp_on`, `tag_stamp`,
  `win_mid` çekimler arası 3,2–5,0 dB. Ortak neden: kısa sivri nesne sesleri tepe sınırından (−2 dBFS) ötürü hedefe çıkamıyor.
- Saf ton: `holy_pop_2` %92, `mirror_shine_3` %93 (mantar pop'u ve cam tını doğası gereği tınlar; webm + mp3 ayrı sayıldı → 4 sarı).
- Vuruş sayısı farklı: `holy_pop` 1/1/3, `frost_spread` 4/2/3, `drink_slurp` 2–4, `coin_drain` 3/2/1 (çıtırtı, höpürtü, glug çok
  vuruşlu seslerdir; olay aynı, karakter farklı). Bırakıldı.

### Doğrulanmayanlar
- Hiçbir ses kulakla dinlenmedi; denetim yanlış sesi (ör. "yarasa ıyy" yerine başka bir ses) yakalayamaz. Kontrol sayfasının yalnızca
  1. sayfasına (1/3) bakıldı.
- Paket oyuna bağlanmadı (`game/index.html` yalnızca `ses/ses.js` yüklüyor; `Ses.kur` ve sahne eşlemesi sahne ajanında), tarayıcıda
  çözülüp çalınmadı. Müzik döngü dikişleri yalnızca ölçüldü.

### Yeniden üretim (oyun klasöründen)
```
node ../../../studio-kit/kits/ses/araclar/ses-uret.js --istem ses/kaynak/istem.json --defter tools/ses-harcama.jsonl --tavan 4200 --oran 10 --kuru
node ../../../orkestra/sira.js BG22-ses-master -- python ../../../studio-kit/kits/ses/araclar/ses-master.py --istem ses/kaynak/istem.json --cikti game/assets/ses [olay ...]
node ../../../orkestra/sira.js BG22-ses-muzik -- python ../../../studio-kit/kits/ses/araclar/ses-master.py --istem ses/kaynak/istem.json --cikti game/assets/ses --muzik
node ../../../orkestra/sira.js BG22-ses-denetim -- python ../../../studio-kit/kits/ses/araclar/ses-denetim.py game/assets/ses
node tools/ses-denetim.js
```
Kayıtlar: `ses/kaynak/uret-*.log`, `master-*.out`, `master.log`, `denetim-son.out`. Ham çekimler `ses/kaynak/ham/` (+ `ret/`, `muzik/`).
