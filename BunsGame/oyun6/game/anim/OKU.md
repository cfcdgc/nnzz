# Eye Owe You (BG6) — animasyon tanımları (sahne ajanı için)

Durum: 26 Kasım 2026, animasyon ajanı. Bütün hareket `kits/sahne/kukla.js` tanım dosyalarıdır (gerçek kesilmiş sanat,
`game/assets/art/*.json` atlasları + `sahne/*.webp`). Tanımlar elle değil betikle yazılır; değiştirmek için betiği düzelt ve
yeniden üret:

```
python tools/anim_uret.py [semboller] [maskot] [sahne]      # anim_semboller.py · anim_maskot.py · anim_sahne.py → game/anim/
node <kits>/sahne/kanit/klip-denetim.js game/anim/semboller/*.json game/anim/maskot*.json --out game/anim/klip-denetim.txt --json game/anim/klip-denetim.json
```
Dinlenme pozları `art/parcalar.json`'dan okunur (sanat yeniden kurulursa betiği yeniden çalıştır). QA dokuları:
`python tools/anim_doku.py` → `qa/anim-doku/<anahtar>.webp` (yalnızca önizleme/şerit araçları için; oyun atlasları yükler).

## 1. Dosyalar

| Dosya | Ne | Klipler / durumlar (süre sn; ↻ döngü) |
|---|---|---|
| `semboller/L1..L5, H1..H4, W, S .json` | motorun 11 sembol kimliği (`E.REG` + `W`, `S`) | her birinde `land`, `idle`↻, `win`, `dim`; `W`, `S` ayrıca `anticipate`↻ |
| `semboller/X1.json` | Tag Sale fiyat etiketi (hücrede asılı kaplama; kademe tablosu `kademeler`, rakam kutusu `yazi`) | `land` 0,46 · `idle` 2,6↻ (ipinde sallanır) · `win` 1,0 · `anticipate` 0,5↻ · `pop` 0,4 (bonus sonu sökülür) · `dim` |
| `semboller/X2.json` | I.O.U. pusulası (fiş miline uçan kâğıt; rakam kutusu `yazi`) | `land` 0,4 · `idle` 3,0↻ · `win` 0,96 (saplanma) · `anticipate` 0,48↻ · `dim` |
| `maskot.json` | rehinci, **vitrinin arkasındaki** katman: omuzlar, kulaklar (yaylı), göz (akı, kanlı katman, iris, iki göz bebeği), iki kapak, baş, kaş, ter/gözyaşı/damar, sol elin sırtı | 16 durum (§3) + ek klipler `kulak_silk` 0,62, `kas_kalk` 0,9 (boşta rastgele) · katmanlar: nefes (omuz, kulak), göz kırpma, bakış (`bak`) |
| `maskot_on.json` | rehinci, **çerçevenin önündeki** katman: burun + sol elin 4 parmağı. İki görünmez eklem (`bas_iz`, `elL_iz`) başın ve elin izlerini birebir tekrarlar | aynı 16 durum, aynı süreler + `tikirti` 0,66 (parmak tıkırtısı, boşta 3–6,5 sn'de bir) |
| `maskot_lup.json` | sağ kol + 3 teleskop borusu + mercek halkası + cam + cam parlaması + etiket ipi + fiyat etiketi (yaylı) | hücre başına 4 durum (§4) + ek klipler `titre` 0,6, `nabiz` 0,5, `etiket_cevir` 0,32 |
| `sahne/lamba.json` | sarkıt lamba (≤ 2° salınım) | `idle` 6↻ · `sars` 1,6 |
| `sahne/neon.json` | üç toplu neon (nefes + bozuk tüp) | `idle` 4,8↻ (+ `bozuk` 0,5 rastgele) · `parla` 0,9 |
| `sahne/pervane.json` | lambanın altında dönen pervane (kanat çırpar) | `idle` 3,6↻ |
| `sahne/logo.json` | zincirli tabela (≤ 0,8°) | `idle` 7↻ · `sars` 1,4 |
| `sahne/kasa.json` | çelik kasa (kapı esner) | `idle` · `esne` 0,6 · `zorla` 1,0 |
| `sahne/yazarkasa.json` | yazar kasa (zıplar) | `idle` · `zil` 0,7 · `cekmece` 1,2 (olay `fx cekmece`) |
| `sahne/fis_mili.json` | fiş mili (kâğıtlar vantilatörle çırpınır) | `idle` 2,2↻ · `saplan` 0,45 (pusula saplandığında) |
| `klip-denetim.txt/.json` | zorunlu denetimin çıktısı | |

Sembol klip süreleri: L1 land 0,34 / win 1,0 · L2 0,32 / 1,12 · L3 0,34 / 1,06 · L4 0,36 / 1,0 · L5 0,36 / 1,18 · H4 0,46 / 1,28 ·
H3 0,44 / 1,1 · H2 0,36 / 1,02 · H1 0,42 / 1,3 · W 0,44 / 1,2 (antic. 0,6) · S 0,5 / 1,3 (antic. 0,66). `idle` döngüleri 3,5–6,4 sn,
`dim` 0,18 (kararır ve kalır). Her kazanç kendi nesnesinin işi (10: tahterevalli + delikten kıvılcım; J: zincirden çekilip bırakılır,
taştan damla; Q: delikteki göz iki kez kırpar; K: kollar sırayla yumruk atar + yıldız; A: zıplar, çubuk sallanır, delikten elmas;
tomar: lastik kopar, banknotlar uçar; cam göz: bebek açılır, damarlar; diş: zıplar, çınlama halkaları; yüzük: taş yükselir, ışık
dikenleri; WILD: neon harfler koşu ışığı, toplar zıplar; BONUS: damga, zımba, koçan kopar). İnişler sınıfına göre: harfler kısa
ez-uzat (her harf ayrı imza), diş "tak-tık" iki sert sekme, tomar iki kademeli yumuşak çöküş, BONUS damga çarpması.

## 2. Konum ve boyut (1280×720 tasarım sahnesi)

- **Semboller:** tanım kutusu 256×256 = bir hücre; `a.boyut(114, 114)` (dikeyde 132). Orijin hücre merkezi. Hücre merkezleri:
  x 412 / 526 / 640 / 754 / 868, y 203 / 317 / 431 / 545 (`art/parcalar.json` → `tasarim.mercek`). X1'in `base`'i ipin çivisidir
  (hücrenin sağ üst köşesi), X2'nin kâğıdın tabanı.
- **Maskot ve sahne kuklaları:** üçü de (ve `sahne/*`) **1280×720'lik tanımdır, sahne koordinatında**: `k.view.position.set(640, 360)`,
  `k.boyut(1280, 720)` (ölçek 1). Parça yerleri `parcalar.json`'daki K4 düzenidir; ayrıca yerleştirme yok.
- **Katman sırası (alttan üste):** `bg_duvar` → `logo`, `lamba`, `pervane`, `neon` → **`maskot`** → `bg_tezgah`, `yazarkasa`, `kasa`,
  `fis_mili` → tahta zemini + demirler + semboller → çerçeve → **`maskot_on`** → **`maskot_lup`** → efekt katmanı → bar.
  (Maskotun baş/el sırtı çerçevenin arkasında, burun ve parmaklar önünde; ayrık durmaları bu yüzden.)
- Dikey (720×1280) düzen için tanım yok: aynı tanımlar `view` ölçeği 132/114 ile kullanılabilir ama baş/el yerleri §3'teki dikey
  tabloya göre ayrıca kaydırılmalı (denenmedi).

## 3. Maskot: durumlar ve çağrı

`maskot` ve `maskot_on` **aynı karede** oluşturulur ve **her `tepki`/`birak` ikisine birlikte** gönderilir (aynı süreler, aynı
öncelikler; burun ve parmaklar başın/elin izini eklem üzerinden tekrarlar). Tek yardımcı yeter:
```js
const M = { arka: Sahne.Kukla.olustur(def.maskot), on: Sahne.Kukla.olustur(def.maskot_on), lup: Sahne.Kukla.olustur(def.maskot_lup) };
for (const k of Object.values(M)) { k.view.position.set(640, 360); k.boyut(1280, 720); }
const tepki = (d, o) => (M.on.tepki(d, o), M.arka.tepki(d, o));   const birak = () => { M.on.birak(); M.arka.birak(); };
M.arka.bak(x, y)   // bakış yalnız arka kuklada (iris); hedef sahne koordinatı: lup merkezi, son duran makara, dokunulan yer
```

| Durum | Öncelik | Süre | Motor olayı / ne zaman | Hareket | Olay |
|---|---|---|---|---|---|
| `idle` | taban | 4,2↻ | boşta | nefes (omuz, baş 2 px), göz kırpma, bakış gezinir/izler, kulak silkme, kaş kalkar, parmak tıkırtısı | `finger_tap` (tıkırtıda) |
| `ekspertiz` | 2 | 1,05 | `reveal` başı (lup kayarken); aynı anda `M.lup.oyna('titre', {ek:true})`, `bak(lup)` | öne eğilir, göz kısılır (üst kapak +17, alt −24), kaş iner + eğilir, bebek küçülür | `ogre_hmm` (bekleme 4 sn) |
| `beklenti` → `beklenti_tut` | 2 | 0,4 → 1,2↻ tutulur | fiş ya da mercek beklentisi başı; bitince `birak()` | soluk çeker: göz sonuna kadar açık, bebek iğne, kulaklar dikilir, parmaklar rayı sıkar ve titrer, ter süzülür | `ogre_gasp` (girişte bir kez) |
| `kayip` | 2 | 1,45 | kazanç yok / mercekten geçmedi | omuz silker (baş da), göz devirir (iris yukarıdan döner), yarım kapak, kaş ucu kalkar, parmak tıkırtısı | `ogre_smug` (5 sn), `finger_tap` |
| `kucuk_kazanc` | 2 | 1,3 | mercek dışı kazanç | göz biraz açılır, yazar kasaya (sol alta) bakar, iki parmak bir banknot sayar, yavaş yarım kırpma + iç çekme | `finger_tap`, `ogre_sigh` (5 sn) |
| `odeme_acisi` | 3 | 1,6 | mercekten geçen kazanç, `mult_stamp_N`'den 120 ms sonra | irkilir, göz fırlar, bebek iğne, kanlı göz, damar zonklar, kaş eğilir, kulaklar açılır, parmaklar kasılır | `ogre_pain` (`semis_kademe`: sahne `semis: -kademe` verir) |
| `odeme_acisi_x50` | 3 | 2,0 | aynı, uygulanan çarpan ≥ 50 | + gözyaşı süzülür | `ogre_pain` |
| `acgozluluk` | 2 | 1,3 | 2. BONUS fişi indiğinde (ardından `beklenti`) | göz bebeği fişe döner, kulaklar dikilir, baş kalkar, parmaklar ovuşur | `ogre_greed` |
| `buyuk_kazanc` | 4 | 2,2 | BIG / HUGE DEAL açılırken | göz büyür, kendini tutamaz: iki parmak üç tur banknot sayar, göz ve baş kasaya döner (−2,2°), el rayda kasaya kayar (5 px), ter, sonunda omuzlar çöker | `ogre_sob`, 3× `finger_tap` |
| `cokus` | 5 | 2,4 | DAYLIGHT ROBBERY / `wincap` | göz sıkıca kapanır, iki damla gözyaşı, baş 8 px siner, sol el rayı üç kez döver | `ogre_sob`, 3× `fx ray_vurus` (sarsıntı/toz kancası) |
| `bonus_giris` → `bonus_durus` | 5 | 1,6 → 3,2↻ | `fsTrigger` (kepenk inmeden önce) | senet damgası: el kalkar ve damga gibi çarpar, göz kısılır, sonra açgözlü açılır, bebek fiş olur | `fx senet_damga` (damga izi/mürekkep), `fx sarsinti {guc:4}`, `ogre_smug` |
| `bonus_durus` | 1 | 3,2↻ tutulur | bütün bonus boyunca | kendini beğenmiş yarım kapak, fiş bebek, kaş eğik, kulaklar dik, yavaş nefes; tıkırtı/kulak silkme sürer | |
| `deftere_yaz` | 2 | 1,45 | I.O.U. `ledger.add` (pusula mile uçarken) | sol alttaki fiş miline bakar, göz kısılır, iki kez "not edildi" diye başını sallar, parmak rayda karalar | `ogre_hmm`, `fx iou_yaz` |
| `durtulme` | 3 | 0,8 | oyuncu göze dokununca; önce `bak(dokunulan yer)` | sert kırpma, kaş çatılır, baş geri çekilir, kulaklar silker, iki parmak vurur | `ogre_poke` |
| `uyuklama` | 1 | 3,6 | 15 sn boşta | kapak yavaşça iner, baş düşer, irkilerek uyanır, parmaklar vurur | `ogre_snore` |

**Bonusta:** tepkiler bitince taban durum `idle`'dır; bonus boyunca duruşu korumak için tepkiden hemen sonra `tepki('bonus_durus')`
gönder (kuyruğa girer, tepki bitince açılır). Bonus bitince `tepki('idle', { oncelik: 9 })`.
**Kesin çıkış:** `birak()` normal yoldur; tutulan duruma girişten önce (ilk 0,4 sn) çağrılırsa tutulan duruma geçer — o anda
`tepki('idle', { oncelik: 9 })` kullan (kit isteği yazıldı).

## 4. Lup kolu (`maskot_lup`)

Mercek hücresi **durum adıdır**: `h<makara><satır>` (1×1, makara 0–2, satır 0–3: `h00` … `h23`), `p<makara><satır>` (Paid in Full
2×2, sol üst hücre: `p00` … `p12`; halka ×2, etiket ×1,15), `teklif` (Final Offer, 1–3. makaraların merkezi, halka ×2,4, etiket ×1,3).
`reveal.lens = [m, s, g, y]` → `g === 1 ? 'h'+m+s : g === 2 ? 'p'+m+s : 'teklif'`. Hedef merkezleri tanımda `hedefler`.

| Durum | Öncelik | Ne |
|---|---|---|
| `<h>` | 2, geçiş 0,24 | hücreye gider: kol satıra kayar, borular iç içe uzar/kısalır (uzak hücrede ≤ %6 esner), halka yolda hafif kalkar, hücreye ezilerek oturur, kol geri teper, cam parlar; 0,33 sn'de **etiket döner** → `next` `<h>_bekle` |
| `<h>_bekle` | 1, tutulur | hücrede bekler (1,5 px süzülme, etiket ipinde sallanır) |
| `<h>_kopar` | 3 | ip kopar: etiket aşağı çekilir ve kaybolur (0,15 sn), ip yukarı sıçrar → `next` `<h>_bos` |
| `<h>_bos` | 1, tutulur | etiketsiz, boş ip sarkar; sonraki spinin `<h2>` durumu etiketi geri getirir (yolda belirir, varışta döner) |
| `idle` | taban | `h21_bekle` (dinlenme hücresi 3. makara 2. satır) |
| ek klipler `oyna(ad, { ek: true })` | | `titre` (ekspertiz: mercek titrer) · `nabiz` (mercek beklentisi: halka nabız; beklenti sürdükçe yeniden çal) · `etiket_cevir` (yer değiştirmeden değer değişince) |

Çağrı: spin başında `M.lup.tepki(hucre, { oncelik: 9 })` (önceki varış bitmeden yeni spin gelirse keser), çarpan uçuşunda
`M.lup.tepki(hucre + '_kopar')`. Olaylar:
`sfx lens_slide {hucre}` (0 sn) · `fx odak` (0,24, halka) · `sfx tag_flip {kademe:'sahne'}` + **`fx etiket_yaz`** (0,33: etiketin
rakamını o an yaz; ses bağlayıcısı `semis: [0,2,4,7,9][kademe]` eklemeli) · `sfx mult_snap` + **`fx etiket_uc`** (kopar 0,15: uçan
etiket kopyasını `M.lup.nokta('etiket', 0, 0)` noktasından başlat; fx atlasında `etiket`/`etiket_siyah` var) · `fx mercek_titre`.

**Etiket kademesi ve rakam:** klipler etiketin rengine/dokusuna/ölçeğine dokunmaz. Kademe tablosu tanımda `kademeler`
(×2 krem · ×10 sarı · ×50 turuncu · ×100 kırmızı · ×250+ `etiket_siyah`, ölçek 1,0 → 1,4). Kitte resmi yöntem olmadığı için
(istek yazıldı) `etiket_yaz` anında: `const p = M.lup.rig.parts[M.lup.rig.index.etiket]; p.tint = 0xFFE066; p.tex = 'etiket'; p.sx = p.sy = 1.1;`
(paylaşılan rig; tek lup kuklası var). Rakam kutusu `yazi` = etiket parçasının yerelinde (2,3 ; 33,9), 36×30 px. Etiket yaylı ve
döner: rakamı her karede `nokta('etiket', 2.3, 33.9)` ile yerleştir, açıyı `nokta('etiket',0,0)` → `nokta('etiket',10,0)` farkından al.
Camın içine büyütülmüş hücre sahne tarafından çizilir: merkez `M.lup.nokta('lup_halka', 0, 0)`, iç çap 102 px × halka ölçeği.

## 5. Semboller: sahnenin çağrısı

| Tahta anı | Çağrı |
|---|---|
| makara durunca her hücre | `a.oyna('land')`, bitince `a.oyna('idle', { loop: true, faz: Math.random() })` (kit tahtası `idle`'ı çağırmıyor: istek F1b'de) |
| fiş beklentisi | duran `S` hücrelerinde `a.oyna('anticipate', { loop: true })`, bitince `a.dur()`; WILD'da isteğe bağlı |
| hat kazancı | kazananlarda `win`, kazanmayanlarda `dim` (geri dönüş `a.dur()` / `sifirla()`) |
| bonus tetiği | `S` hücrelerinde `win` (zımba + koçan; sonunda fiş delik ve koçansız kalır) |
| Tag Sale | `X1` aktörü hücreye: `land` (yapışır) → `idle`↻; çarpanda `win`; bonus sonunda `pop` |
| I.O.U. | `X2` aktörü mercekten çıkar (`land`), mile uçuşu sahne yapar, varışta `win` (saplanma) + `sahne/fis_mili` `saplan` |

Ses olayları (`ses/OLAYLAR.md` adları): inişte `land_letter` (L1–L5), `land_cash` / `land_eye` / `land_tooth` / `land_ring` (H4–H1),
`land_wild`, `scatter_land_1` (`{sira:true}`: bağlayıcı o spinin kaçıncı fişi olduğuna göre `_1/_2/_3`'e çevirir); kazançta
`win_cash` / `win_eye` / `win_tooth` / `win_ring`; tetikte `scatter_land_3`; X1 `tag_stick`, `mult_snap`; X2 `iou_stick`.
**Bağlayıcı süzmeli:** OLAYLAR "makara başına en çok bir iniş sesi (en değerlisi), turboda yok" diyor; klip her hücrede olay atar,
`Sahne.sfx` bağlayıcısı makara başına birini çalar. Sembol türü başına spin başına bir `win_*`. `bekleme` alanı = önerilen sessiz süre (sn).
`fx` olayları efekt kancalarıdır (`a.on('fx', e => …)`, nokta: `a.nokta(e.data.parca, 0, 0)`): `kivilcim`, `toz`, `isilti`, `damla`,
`yildiz`, `lastik_kopma`, `banknot`, `halka`, `isin`, `neon`, `murekkep`, `konfeti`, `kocan_dusme`, `etiket_yuz`.

## 6. Sahne kuklaları (§6d)

| Kukla | Ne zaman |
|---|---|
| `lamba.sars`, `logo.sars` | büyük kazanç açılırken |
| `neon.parla` | bonus girişi |
| `kasa.esne` / `kasa.zorla` | her kazanç / büyük kazanç (Paid in Full'da kasa açık dokusu sahnenin işi) |
| `yazarkasa.zil` / `yazarkasa.cekmece` | tutar sayımı bitince / büyük kazanç (`fx cekmece` → çekmece ve banknot yağmuru) |
| `fis_mili.saplan` | I.O.U. pusulası saplandığında |
| `pervane` | sürekli |

## 7. Kanıt ve sınırlar

- Denetim: `klip-denetim.txt` (ihlal 0; kazanç benzerliği en çok 0,54, iniş en çok 0,59). Sahne kuklaları ayrıca:
  `node <kits>/sahne/kanit/klip-denetim.js game/anim/sahne/*.json` (ihlal 0).
- Şeritler ve tam boy kareler: `qa/anim-serit/<id>-win.png|-land.png` (klip-serit.js, gerçek atlas; `bash qa/anim-serit/run.sh`,
  `python qa/anim-serit/birlestir.py`), maskot durumları 1:1 `node qa/anim-sahne/cek.js` → `qa/anim-sahne/out/` (PNG'ler yer
  kaplamasın diye birleştirildikten sonra silindi; `python qa/anim-sahne/birlestir.py`); birleşik sayfalar
  `orkestra/kanit/BG6-klipler.jpg`, `BG6-maskot-durumlar.jpg`, `BG6-maskot-sahnede.jpg`.
- **karar: ajan** — maskot üç kuklaya bölündü (arka / ön / lup): çerçeve başla burnun, el sırtıyla parmakların arasında; tek kap
  bu z sırasını kuramaz. Burun/parmak görünmez eklemlerle başı/eli izler; iki kukla aynı tepkileri almazsa ayrışır.
- **karar: ajan** — tam kapanışta alt kapak 46 px çıkar (not 37 px diyor; alt kapağın üst kenarı kavisli, 37'de 1:1 karede ortada
  yarık kaldı). Üst kapak 41 px. Kaş ekranın üst kenarında: 5 px'ten fazla kalkınca görünmez, ifadeler kaşın eğimiyle kuruldu.
- **karar: ajan** — TASARIM 6c-9'daki "baş vitrinin arkasına dalar" yapılmadı: burun çerçevenin önünde, baş inerse burun tahtanın
  üstünde asılı kalır. Bonus girişi = senet damgası + açgözlü duruş; baş en çok 8 px iner (çöküş).
- **karar: ajan** — "kasaya uzanma": sol el çerçevenin köşesini geçemez (el sırtının alt yarısı çerçevenin arkasında; köşeyi geçince
  kesik açığa çıkar), bu yüzden el rayda 5 px kasaya kayar, göz ve baş kasaya döner, parmaklar banknot sayar.
- Kordon (`kordon`, kepenk ipi) kullanılmadı: sağ el lupu tutuyor, ikinci el yok. Kepenk sahne efekti.
- Lup alt satırda (`h*3`) etiketi çerçevenin alt kenarından tezgâhın üstüne sarkar (önde, kesilmez).
- Doğrulanmadı: oyun içinde (Tahta + efekt + ses) birlikte çalışma, gerçek kare hızı, dikey düzen, `Sahne.sfx` süzgeci.
