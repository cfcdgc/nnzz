# Eye Owe You (BG6) — ses olayları sözleşmesi (sahne ve animasyon ajanı için)

Durum: **26 Kasım 2026, ses ajanı.** Paket `game/assets/ses/` (manifest format 2, `brand: buns`), kaynak `ses/kaynak/istem.json`.
**Sesleri kimse dinlemedi**; yalnızca ölçüldü (`game/assets/ses/denetim/`). Dinleme sayfası: `game/assets/ses/denetim/dinle.html`.

Bağlama (kits/ses/README.md §1): `Ses.kur({ packs: [{ base: 'assets/kit/ses/' }, { base: 'assets/ses/' }], key: 'eye-owe-you' })`,
`Sahne.sfx.bagla((ad, o) => Ses.cal(ad, o))`. Arayüz sesleri (`ui_*`) markanın kitinden gelir, burada yoktur.
Klip `sfx` olaylarında **aşağıdaki adlar aynen** kullanılır (TASARIM §7 satırı → ad eşlemesi son bölümde).

Paket durumu (26 Kasım 2026, devam turu): 63 olay, 170 çekim + 2 müzik; `ses-denetim.py` **kırmızı 0**, sarı 15 (gerekçeler `NOTLAR.md` → Ses).
Aşağıdaki tablolardaki çağrılar sözleşmedir; çekim sayıları ve rol/öncelik için tek doğru kaynak `game/assets/ses/manifest.json`. Özet:

<details><summary>Olay → rol · öncelik · çekim (manifestten)</summary>

| Olay | Rol | p | Çekim | Döngü/seri |
|---|---|---:|---:|---|
| `spin_start` | reel | 1 | 3 |  |
| `lens_slide` | reel | 1 | 3 |  |
| `tag_flip` | land | 1 | 5 |  |
| `reel_stop` | reel | 1 | 4 |  |
| `land_letter` | land | 2 | 3 |  |
| `land_cash` | land | 2 | 3 |  |
| `land_eye` | land | 2 | 3 |  |
| `land_tooth` | land | 2 | 3 |  |
| `land_ring` | land | 2 | 3 |  |
| `land_wild` | land | 2 | 3 |  |
| `scatter_land_1` | land | 2 | 3 |  |
| `scatter_land_2` | land | 2 | 3 |  |
| `scatter_land_3` | land | 2 | 3 |  |
| `anticipation` | reel | 2 | 2 | döngü |
| `anticipation_end` | land | 2 | 3 |  |
| `win_small` | win | 1 | 3 |  |
| `win_mid` | win | 2 | 3 |  |
| `win_big` | win | 2 | 3 |  |
| `win_cash` | win | 2 | 3 |  |
| `win_eye` | win | 2 | 3 |  |
| `win_tooth` | win | 2 | 3 |  |
| `win_ring` | win | 2 | 3 |  |
| `tag_big` | multiplier | 3 | 3 |  |
| `mult_snap` | reel | 2 | 4 |  |
| `mult_stamp_1` | multiplier | 2 | 3 |  |
| `mult_stamp_2` | multiplier | 2 | 3 |  |
| `mult_stamp_3` | multiplier | 3 | 3 |  |
| `mult_stamp_4` | multiplier | 3 | 3 |  |
| `mult_stamp_5` | multiplier | 3 | 3 |  |
| `iou_stick` | land | 2 | 3 |  |
| `iou_pay` | win | 3 | 3 |  |
| `tag_stick` | land | 2 | 3 |  |
| `ledger_tick` | land | 2 | 3 |  seri |
| `count_tick` | reel | 2 | 3 |  seri |
| `count_end` | win | 2 | 3 |  |
| `ogre_hmm` | voice | 2 | 3 |  |
| `ogre_smug` | voice | 2 | 3 |  |
| `ogre_sigh` | voice | 2 | 3 |  |
| `ogre_gasp` | voice | 2 | 2 |  |
| `ogre_greed` | voice | 2 | 2 |  |
| `ogre_pain` | voice | 2 | 3 |  |
| `ogre_sob` | voice | 3 | 3 |  |
| `ogre_poke` | voice | 3 | 3 |  |
| `ogre_snore` | voice | 3 | 2 |  |
| `finger_tap` | land | 2 | 3 |  |
| `shutter_down` | big | 3 | 2 |  |
| `shutter_up` | big | 3 | 2 |  |
| `padlock` | land | 3 | 3 |  |
| `bonus_enter` | big | 3 | 2 |  |
| `bonus_exit` | big | 3 | 2 |  |
| `sig_iou` | big | 3 | 1 |  |
| `sig_tag` | big | 3 | 2 |  |
| `sig_paid` | big | 3 | 2 |  |
| `retrigger` | win | 3 | 3 |  |
| `mystery_flip` | land | 3 | 3 |  |
| `mystery_reveal` | big | 3 | 2 |  |
| `total_receipt` | win | 3 | 3 |  |
| `bigwin_1` | big | 3 | 2 |  |
| `bigwin_2` | big | 3 | 1 |  |
| `bigwin_3` | big | 3 | 2 |  |
| `bigwin_max` | big | 3 | 1 |  |
| `amb_shop` | ambience | 2 | 1 | döngü |
| `amb_rain` | ambience | 3 | 1 | döngü |

</details>

Sütunlar: **rol** (veriyolu, oda payı, perde oynaması motor tarafından) · **p** öncelik (1 = ilk yükleme, her spinde; 2 = sık;
3 = nadir, tembel çözülür: bonus öncesi `Ses.isit([...])`) · **çekim** (pakette; motor karışık torbayla seçer) · **tier / semis**
(çağrıya verilecek seçenek) · **döngü** (`Ses.dongu` / `Ses.dur`).

## 1. Makara ve ekspertiz (her spin)

| Ad | Ne zaman (motor olayı / animasyon olayı) | Rol | p | Çağrı |
|---|---|---|---:|---|
| `spin_start` | `reveal` başı, makaralar akmaya başlarken (kit `tahta.js` kendisi çağırır) | reel | 1 | `Ses.cal('spin_start')` |
| `lens_slide` | 6b-1: lup yeni hücreye kayarken (kayışın **başında**; ses klik + zip, 220 ms hareketle biter) | reel | 1 | `Ses.cal('lens_slide', { pan })` pan = hedef makara (−0,5 … 0) |
| `tag_flip` | 6b-1: etiket ölçekX 1 → 0 → 1 dönerken, **0 anında** (yeni değer görünür) | land | 1 | `Ses.cal('tag_flip', { semis: [0, 2, 4, 7, 9][kademe] })` kademe: ×2–3 = 0, ×5–10 = 1, ×25–50 = 2, ×100 = 3, ×250–500 = 4 |
| `tag_big` | `reveal.value ≥ 25` ise `tag_flip`'ten 60 ms sonra (büyük etiket vurgusu; kazanıp kazanmadığına bakılmaz) | multiplier | 3 | `Ses.cal('tag_big', { tier: kademe - 1, semis: [0, 2, 4][kademe - 2] })` |
| `reel_stop` | her makara oturduğunda (kit `tahta.js` çağırır; `reel` = 0–4) | reel | 1 | `Ses.cal('reel_stop', { pan: (reel - 2) * 0.3, semis: reel * 0.5 })` (4 çekim + makara başına hafif perde merdiveni) |
| `land_letter` | duran makarada en değerli sembol harf (L1–L5) ise, makara başına **en çok bir** iniş sesi | land | 2 | `Ses.cal('land_letter', { vol: 0.6 })`; turboda çalmaz |
| `land_cash` · `land_eye` · `land_tooth` · `land_ring` | duran makarada H4 / H3 / H2 / H1 varsa (en değerlisi; makara başına bir) | land | 2 | `Ses.cal('land_ring')`; turboda çalmaz |
| `land_wild` | WILD levhası inip harfler yanarken (6a WILD inişi) | land | 2 | `Ses.cal('land_wild')` |
| `scatter_land_1` / `_2` / `_3` | BONUS fişi çarparak indiğinde; ad = o spinde inen kaçıncı fiş olduğu (4. ve 5. fiş `_3` + `semis: 2` / `4`) | land | 2 | `Ses.cal('scatter_land_' + Math.min(n, 3), { semis: n > 3 ? (n - 3) * 2 : 0 })` |
| `anticipation` | **döngü.** 6b-3 fiş beklentisi ya da 6b-4 mercek beklentisi başlarken (kit `tahta.js` `anticipation` olayı) | reel | 2 | `Ses.dongu('anticipation', { rate: 1 })`; ikinci beklenti makarasında `rate: 1.08` |
| `anticipation_end` | beklenti makarası durduğunda (kit `anticipation_end`); önce `Ses.dur('anticipation', 0.08)` | land | 2 | `Ses.cal('anticipation_end')` |

## 2. Kazanç ailesi

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `win_small` | `win` olayı, spin kazancı < 1× (kit `tahta.js` `win` olayı buraya eşlenir) | win | 1 | `Ses.cal('win_small', { tier: 0 })` |
| `win_mid` | `win`, 1× ≤ kazanç < 5× | win | 2 | `Ses.cal('win_mid', { tier: 1 })` |
| `win_big` | `win`, 5× ≤ kazanç < 20× (20× ve üstü büyük kazanç kademeleri, §6) | win | 2 | `Ses.cal('win_big', { tier: 2 })` |
| `win_cash` · `win_eye` · `win_tooth` · `win_ring` | kazanan hatta H4 / H3 / H2 / H1 kazanç oyununu oynarken (6a "Kazanç" sütunu; klip `sfx` olayı). Bir spinde sembol türü başına bir kez; aile sesinin **üstüne** | win | 2 | `Ses.cal('win_ring', { tier: count - 3, delay: 0.08 })` |
| (harfler) | L1–L5 kazancı: ayrı ses yok, yalnızca aile sesi (`win_small` / `win_mid`), hat sayısına göre `semis: Math.min(hatSayısı - 1, 4)` | | | |
| `count_tick` | **seri.** tutar sayarken (6b-6 sayım, büyük kazanç, toplam fişi): `Sahne.Efekt` sayaç `ses: 'count_tick'` | reel | 2 | `const s = Ses.sayim('count_tick'); s.tik(); … s.bitir()` (gam 0-2-4-7-9, en çok 24 basamak) |
| `count_end` | sayım bittiğinde (son rakam oturur, yazar kasa zili) | win | 2 | `Ses.cal('count_end', { tier })` |

## 3. Çarpan mekaniği (mercekten geçen kazanç; 6b-6)

Sıra: taban toplamı yazılır (`win_*`) → `mult_snap` → 350 ms uçuş → `mult_stamp_N` → sayım (`count_tick` … `count_end`).

| Ad | Ne zaman | Rol | p | Çağrı |
|---|---|---|---:|---|
| `mult_snap` | etiketin ipi koptuğu an (uçuşun başı; ses "pıt" + vınlama) | reel | 2 | `Ses.cal('mult_snap')` |
| `mult_stamp_1` | etiket tutara çarptığında, uygulanan çarpan (`win.lines[].mult`) ×2–×3 | multiplier | 2 | `Ses.cal('mult_stamp_1', { tier: 0 })` |
| `mult_stamp_2` | ×4–×10 | multiplier | 2 | `tier: 1` |
| `mult_stamp_3` | ×11–×50 | multiplier | 3 | `tier: 2` |
| `mult_stamp_4` | ×51–×100 | multiplier | 3 | `tier: 3` (müziği kendisi kısar) |
| `mult_stamp_5` | ×101 ve üstü (I.O.U. defteri ve Paid in Full'da toplam çarpan da buraya girer) | multiplier | 3 | `tier: 4` (müziği kendisi kısar) |

Seri kademe kademe büyür: damga → damga + zil → damga + ka-ching + bozukluk → büyük kasa + para yağmuru → bando vurgulu en büyük.
Aynı kademe art arda gelirse motor çekimi değiştirir; ek olarak `semis` vermeye gerek yok.

## 4. Maskot (tek gözlü rehinci; sözsüz; `voice` grubu = aynı anda tek ağız)

| Ad | Durum (TASARIM 6c) | p | Çağrı / not |
|---|---|---:|---|
| `ogre_hmm` | 2 Ekspertiz: spin başı, **her spinde değil** (bekleme süresi 4 sn; değer ≥ ×10 ise her zaman) | 2 | turboda çalmaz |
| `ogre_gasp` | 3 Nefes tutma: mercek ya da fiş beklentisi başlarken | 2 | `anticipation` döngüsüyle birlikte |
| `ogre_smug` | 4 Ucuz kurtuldu: kazanç yok / mercekten geçmedi (bekleme 5 sn; etiket ≥ ×10 iken her zaman) | 2 | turboda çalmaz |
| `ogre_sigh` | 5 Küçük kazanç: mercek dışı kazanç (bekleme 5 sn) | 2 | turboda çalmaz |
| `ogre_pain` | 6 Ödeme acısı: `mult_stamp_N` çarpmasından 120 ms sonra | 2 | `semis: -kademe` (büyük çarpanda daha kalın) |
| `ogre_greed` | 7 Açgözlülük: 2. BONUS fişi indiğinde | 2 | |
| `ogre_sob` | 8 Çöküş: büyük kazanç kademesi açılırken ve toplam fişinde (gözünü siler) | 3 | |
| `ogre_poke` | 10 Dürtülme: oyuncu göze dokununca | 3 | |
| `ogre_snore` | 11 Uyuklama: 15 sn boşta (irkilme dahil tek ses) | 3 | turboda çalmaz |
| `finger_tap` | 1 Bekleme ve 4: parmaklar rayı tıkırdatırken (klip `sfx`; 4 vuruşluk tek rulo, ilk parmak anında) | 2 | rol `land`, bekleme 1,5 sn, turboda çalmaz |

## 5. Bonuslar

| Ad | Ne zaman | Rol | p | Çağrı / not |
|---|---|---|---:|---|
| `shutter_down` | 6b-7 / 6b-11: kepenk inerken (420 ms inişin başı; çarpma sesi dosyanın içinde) | big | 3 | müziği kısar |
| `padlock` | kepenk altta sektikten sonra asma kilit "klik" | land | 3 | |
| `bonus_enter` | `fsTrigger`: başlık kartı kepengin üstüne çarptığında | big | 3 | müziği kısar; hemen ardından imza sesi |
| `sig_iou` · `sig_tag` · `sig_paid` | `fsTrigger.kind` = `iou` / `tag` / `paid`: başlık kartında bonusa özel resim belirirken (her bonusun imzası) | big | 3 | girişten önce `Ses.isit(['bonus_enter', 'sig_' + kind, 'shutter_up', 'music:bonus'])` |
| `shutter_up` | "PRESS TO CONTINUE" sonrası kepenk yukarı sarılırken; bonustan çıkışta da | big | 3 | ardından `Ses.muzik('bonus')`, `Ses.ortam('amb_rain')` |
| `iou_stick` | I.O.U. Spins `ledger.add`: pusula fiş miline saplandığında (450 ms uçuşun sonu) | land | 2 | `semis: Math.min(defterdekiFişSayısı, 10)` |
| `iou_pay` | I.O.U. Spins `ledger.paid`: defter ödenirken, `mult_snap`'ten **önce** (fişler milden sökülür) | win | 3 | `tier: 2` |
| `tag_stick` | Tag Sale `reveal.tag`: etiket hücreye yapıştığında; `fsTrigger.tags` başlangıç etiketlerinde 120 ms arayla | land | 2 | `semis: [0, 2, 4, 7, 9][kademe]` |
| `ledger_tick` | **seri.** Paid in Full `reveal.ledger`: defter tabelası sayarak artarken, basamak başına | land | 2 | art arda çağrı kendiliğinden yarım ton yükselir (4 sn durunca baştan) |
| `retrigger` | `retrigger` olayı (+4 spin) | win | 3 | `tier: 1` |
| `mystery_flip` | 6b-12: ters inen fiş çevrilirken (fiş başına; ölçekX 0 anı) | land | 3 | `semis: sıra * 2` |
| `mystery_reveal` | Mystery sonucu belli olduğunda (son damga; 5. damgada `semis: 2`); damgaların kendisi `scatter_land_1/2/3` | big | 3 | müziği kısar |
| `total_receipt` | 6b-10 `fsEnd`: yazar kasadan toplam fişi çıkarken | win | 3 | sayım yine `count_tick` / `count_end` |
| `bonus_exit` | 6b-11: sahne gece dükkânına dönerken (pusulalar uçar) | big | 3 | ardından `Ses.muzik('base')`, `Ses.ortam('amb_shop')` |

## 6. Büyük kazanç kademeleri (6b-9; rol `big`, hepsi müziği kısar, aynı anda tek)

| Ad | Eşik (TASARIM §1) | Başlık | Çağrı |
|---|---|---|---|
| `bigwin_1` | ≥ 20× | BIG DEAL | `Ses.cal('bigwin_1', { tier: 2 })` |
| `bigwin_2` | ≥ 50× | HUGE DEAL | kademe atlarken öncekini `stop(0.15)` ile kes, `Ses.cal('bigwin_2', { tier: 3 })` |
| `bigwin_3` | ≥ 150× | DAYLIGHT ROBBERY | `Ses.cal('bigwin_3', { tier: 4 })` |
| `bigwin_max` | `wincap` (5.000×) | maks. kazanç | `Ses.cal('bigwin_max', { tier: 4 })` |

## 7. Ortam ve müzik

| Ad | Ne | Çağrı |
|---|---|---|
| `amb_shop` | **döngü**, ortam yatağı: gece dükkânı (vantilatör, saat tik tak, neon, uzak trafik). Ana oyun | `Ses.ortam('amb_shop')` |
| `amb_rain` | **döngü**, ortam yatağı: cama yağmur + neon. Bonus sahneleri | `Ses.ortam('amb_rain')` |
| `music:base` | müzik katmanı, ana oyun: tembel, sinsi gece cazı-funk (96 BPM) | `Ses.muzik('base')` |
| `music:bonus` | müzik katmanı, I.O.U. Spins ve Tag Sale: hızlı soygun cazı (124 BPM) | `Ses.muzik('bonus')` |
| `music:hidden` | Paid in Full: ayrı parça **üretilmedi** (kredi), `bonus`'un takma adı | `Ses.muzik('gizli')` |

## 8. TASARIM §7 satırı → olay adı

| TASARIM §7 | Olay adı |
|---|---|
| spin başı | `spin_start` |
| lup kayması | `lens_slide` |
| etiket dönmesi (değer) | `tag_flip` (+ `tag_big`) |
| makara duruşu | `reel_stop` |
| harf inişi | `land_letter` |
| para / diş / yüzük / cam göz inişi | `land_cash` / `land_tooth` / `land_ring` / `land_eye` |
| WILD inişi | `land_wild` |
| BONUS inişi (1., 2., 3.) | `scatter_land_1` / `_2` / `_3` |
| scatter beklentisi | `anticipation` (döngü) + `anticipation_end` |
| mercek beklentisi | `anticipation` + `ogre_gasp` |
| hat kazancı küçük / orta | `win_small` / `win_mid` (+ `win_big`, + sembol sesleri `win_cash` / `win_eye` / `win_tooth` / `win_ring`) |
| çarpan uçuşu + çarpma | `mult_snap` + `mult_stamp_1` … `_5` |
| tutar sayımı | `count_tick` (seri) + `count_end` |
| dev: homurtu / inleme / iç çekme / "hıh" | `ogre_hmm`, `ogre_smug` / `ogre_pain`, `ogre_sob` / `ogre_sigh`, `ogre_gasp` / `ogre_greed`, `ogre_poke`, `ogre_snore` |
| parmak tıkırtısı | `finger_tap` |
| kepenk iniş / kalkış / kilit | `shutter_down` / `shutter_up` / `padlock` |
| I.O.U. pusulası saplanması | `iou_stick` (+ ödeme `iou_pay`) |
| fiyat etiketi yapışması (Tag Sale) | `tag_stick` |
| defter artışı (Paid in Full) | `ledger_tick` |
| büyük kazanç 1 / 2 / 3 | `bigwin_1` / `bigwin_2` / `bigwin_3` (+ `bigwin_max`) |
| toplam fişi | `total_receipt` |
| (bonus girişi / çıkışı, imzalar, Mystery) | `bonus_enter`, `bonus_exit`, `sig_iou`, `sig_tag`, `sig_paid`, `retrigger`, `mystery_flip`, `mystery_reveal` |
| arayüz | kit (`ui_*`) |
| ortam | `amb_shop`, `amb_rain` |

## 9. Kit `tahta.js` olay adları (eşleme sahne tarafında)

`spin_start`, `reel_stop`, `anticipation`, `anticipation_end` pakette **aynı adla** var. `win` → kazanç büyüklüğüne göre
`win_small` / `win_mid` / `win_big`. `drop_land`, `drop_out`, `pop`, `transform` bu oyunda kullanılmaz (tumble yok): bağlayıcıda yut.

karar: ajan (ses) — rol seçimleri ölçüm kapısına göre yapıldı: vuruşla başlayan kısa sesler `reel` / `land` (master vuruşa
kırpar), kabararak gelenler `win` / `big` / `voice`. `iou_pay` bu yüzden `win` rolünde.

karar: ajan (ses, devam turu) — `count_tick` `reel` rolüne alındı (yazar kasa tuşu bir vuruştur; `win` rolünde 4 dB sınırlayıcıyla
hedefe çıkamayıp üç kez reddedildi). Doğası sivri olan olayların master hedefi rolün varsayılanından kısık: `tag_flip` / `mult_snap` /
`tag_stick` −21, `land_cash` −21, `count_tick` / `mystery_flip` / `iou_stick` / `ledger_tick` / `land_tooth` −20, `land_eye` / `land_wild` −19.
Fiş inişleri ve küçük çarpan damgaları **kademeli** yükselir: `scatter_land_1` −19 → `_2` −17 → `_3` −15; `mult_stamp_1` −17 → `_2` −16 →
`_3`…`_5` −13. Sahne bu farkı `vol` ile düzeltmesin; seri bilerek böyle.
