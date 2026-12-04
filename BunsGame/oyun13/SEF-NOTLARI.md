# BG38 Hyena Overdue — şef notları (Aşama A, 4 Aralık 2026)

Klasör `asteraworks/BunsGame/oyun13` (şablondan kopya; `tools/ayar.json` port 8930, slug `hyena-overdue`). Commit/push, Studio yok.
Tasarım `TASARIM.md`, olaylar `math/OLAYLAR.md`, K2 puanı `art/k2/K2-PUAN.md`, kontak tabakası `art/k2/tabaka.jpg`.

## Kararlar (karar: ajan)
1. **Ek bonus yükseltme değil, çekme.** Konsept "SEIZED: en düşük sembol bir üstüne yükselir" diyordu. Motorda yükseltme (10 → J
   birleşmesi) Tow Night dağılımını çok sivrileştirdi (CV 2–2,7; taban std 7,5 sınırını zorluyor). Çekme (en düşük sembol makaralardan
   kaldırılır, kalanlar daha sık düşer) aynı hissi verip CV ~1,3. Tür hâlâ 10 (sembol seti değişimi); olay `seized`. K2'deki
   `seized-ani.jpg` dönüşümü gösteriyor: Aşama B kancayla çekme olarak yeniden üretmeli.
2. **Overdue oranı** (her bonusta seviyeyle büyüyen çarpan, kural 24'ün ikinci büyüyen şeyi): Tow Night ×5/6/9/13, Impound ×6/9/14/20/28,
   Repo King ×6/9. Konseptin "küçük taban × büyük çarpan" örneğine (0,2× yol × faiz × bonus çarpanı) uyar.
3. **Fiyatlar** motor ölçümünden: Late Notice 2×, Final Notice 75×, Tow Night 100×, Impound 300×, Mystery Lot 260× (≈ 0,6·Tow +
   0,32·Impound + 0,08·Repo King ortalaması / 0,9669). Repo King tabanı 450× (≥ 1,5 × 260), Final Notice tabanı 15× (= %20 × 75).
4. **Final Notice** tek spin: 10 ve J çekilmiş, 3 makaraya (2–6 arası) büyük faizli damga (×2…×25). Konseptte yoktu; Buns mod setinin
   tek spin alımı.
5. **Mystery Lot** paylar %60/%32/%8 (ORTAK-2aralik §2.9–10: tek spin, makara 1–2 her zaman BONUS, boş yok, kart yok).
6. **Repo King** başlangıçta harfler çekilmiş (seviye 5), tek haciz küveti çeker; BONUS düşmez (ek dönüş yok), büyüyen şey yapışkan
   damga ×2→×4 + oran.
7. Kapak/oyun tutarlılığı: oyundaki kaskette "TOW" yerine kanca amblemi (öneri; Aşama B).
8. K2 madde 4 (koyu %19,5, en büyük ton kutusu %49) renk düzeltmesiyle çözülür, yeni üretim gerekmez (K2-PUAN.md).

## Matematik
Komutlar (oyun klasöründen):
```
node <kök>/orkestra/sira.js bg38-math -- node math/run.js        # tam derleme (~birkaç dk), math/build.log
node math/ekbonus.js                                              # report.extraBonus (ek bonus + imza sıklığı)
node <kök>/orkestra/sira.js bg38-verify -- node math/verify.js   # "All checks passed."  math/verify.log
node math/oynaklik.js                                             # math/oynaklik.json (Studio Volatility)
node <kök>/studio-kit/orkestra/araclar/mystery-taban.js publish 260
node math/olc.js [modlar] [N]                                     # ayar için hızlı doğal tarama (yayın değil)
```
### Sonuç (4 Aralık, tam derleme + doğrulama)
- `math/verify.log`: **All checks passed.** (1.111.659 kitap kendi kural kopyasıyla yeniden oynandı; 8.533 kitap motorla bayt bayt).
  RTP her modda %96,68997–96,69006 (bant 96,685–96,695). `report.checks` 24/24 true. `publish/` **216,6 MB**.
- Base std **6,114** (≤ 7,5; `math/oynaklik.json`), base isabet 1/1,60. Maks. 5.000× her modda doğal tur: base 1/6,30 M, Late Notice
  1/694 bin, Final Notice 1/28.897, Tow Night 1/84.766, Impound 1/264, Mystery Lot 1/300. Eğme |λ| ≤ 0,042.
- Final Notice en az 15× (= fiyatın %20'si), ortanca 45,1×. Mystery Lot (`math/mystery-taban.log`): Repo King min 450×, p10 450×
  (≥ 390), fiyat altı %0; reels 1–2 BONUS 90.413/90.413 kitapta.
- Ek bonus: haciz Tow Night'ların %93,1'inde, Impound %96,0, Repo King %75,1; base'de hacizli tur 1/1.375 spin. İmza olay (damga)
  açılış spinlerinin %11,72'si (verify sayımı 43.036 / 371.326 kitap).
- Ayrıntılı tablo `TASARIM.md` §9.

## Aşama B'ye uyarı
- `game/` hâlâ şablonun ön yüzü (`oyun.js`, `sahne-oyun.js`); motor artık bu oyunun (`window.Motor`, olaylar `math/OLAYLAR.md`).
  `game/engine.js` ve `game/demo-pack.js` run.js'in ürettiği (bu oyunun) dosyalar; şablon sahnesi bu olaylarla çalışmaz, yeniden yazılır.
- Şablondan gelen `math/` dosyaları (run/verify) bu oyununkiyle değiştirildi; `math/validation.json`, `report.json` bu derlemenin.
- `kit-kur` çalıştırılmadı. Tarayıcı açılmadı (temizle.js gerekmedi).
- Doğrulanmayan: sanatın oyunda görünümü, `seized-ani.jpg` yeni kurala uymuyor (çekme yerine dönüşüm), kapak ızgara anahtarı açılmadı.

## Aşama B (4 Aralık 2026) — kararlar
- karar: ajan — çerçeve kodla, modüler: üst ray (başlık levhası), iki boyalı direk, kodla bölücüler, alt kasa (deck), koyu düz zemin.
  Tekerlek/şasi yok (bar çevresi boş kalsın). Vinç direği/bumu ekranda yok: haciz anında **zincir + kanca üst raydan her sütuna iner**
  (60 ms arayla), haczedilen sembolün her hücresini kaldırıp götürür, yerine yenisi düşer (şef notu 2 ve 3: dönüşüm değil çekme).
- karar: ajan — kol (lever) alt kasanın (deck) sağ ucunda, dinlenmede hafif geriye yatık (0,32 rad); avuç topuza yakınsa kol avucu izler,
  değilse dinlenme açısına döner (aşağı, bar bölgesine hiç inmez). Haciz klibinde sırtlan kolu çeker: kol 0,14 sn'de 0,7 rad'a iner,
  0,18 sn bekler, 0,45 sn'de geri gelir; topuzdan kıvılcım + `lever_pull`. Kaldırılan yumruk (react_big) sağ omuz/yelek kapağının altından çıkar.
- karar: ajan — yatayda sırtlan tahtanın sağında ayakta, dikeyde rayın üstünde. Oran rozeti rayın sol ucunda, SEIZED sayaç pip'leri sağ ucunda
  (rakam atlasında "/" yok: sayaç pip ile).
- karar: ajan — ilk 30 sn olayı: her 5. boş spinde sırtlan "tease" (damga sallar) + taban oyununda LATE FEE damgası iniş klibi.
- karar: ajan — karşılama imza kartı "Seized & Towed"; Final Notice zarfı (notice) + raya damgalar + sütun işaretleri.
- karar: ajan — arka plan parlaklığı ×1,06 (K2 madde 4); renk ölçümü oyun içinde `qa/kanit/olcum.md`.
- karar: ajan — ses (kural 30, 4 Ara: tavan 2.700 kredi, önce sentez, ElevenLabs yalnız kimlik olaylarına, başka oyundan ödünç yok):
  17 olay **kodla sentez** (`art/ses/sentez.py`: makara, iniş, çan, cırcır, etiket, sayım, kazanç arpejleri, 0 kredi); `land_wild` =
  `stamp_slam` takma adı; ElevenLabs yalnız 17 kimlik olayı (damga, kol, zincir, kanca, sırtlan kahkahası, anahtar, kamyon, büyük kazanç
  kademeleri, bonus girişi/geçiş/toplam, ortam) + iki müzik (taban 30 sn funk, bonus 24 sn surf-funk; gizli = bonus takma adı).
  Kısa bir süre kurulan ödünç paket (eski anahtar 493 kredide bitmişti) **silindi**, hiçbir dosyası kalmadı.
- karar: ajan — kabuk-test popout grubu kitin kendi klasörüne (`kits/ui-core/qa`) yazdığı için koşulmadı; aynı ölçü (`__popOlc`, kitin
  test dosyasından okunur) bu oyunun `tools/checks.js` `popout` grubunda gerçek oyunda 400×225 ve 640×360'ta koşar (alım, onay, ayar, kurallar).
- karar: ajan — sembol kazanç klipleri klip denetimine göre yeniden yazıldı (her sembolde karşı hareket → eylem → oturma; çiftler arası
  benzerlik ≤ 0,85): Q yavaş eğilip geç sıçrar, J yavaşça uzayıp jöle gibi geri çakılır, K erken tek ağır tepinme, küvet çalkalanır,
  avize süzülür, tasma havada asılı kalır, WILD eğilerek yükselip geç çarpar, BONUS lambası döner gibi atar. Sırtlanın react_big kol
  kaldırışı yumuşatıldı (tek karede %19 sıçrama vardı).
- Harcama (4 Ara sonu): görsel 0,7602 $ (tavan 1,85), ses 1.695 / 2.700 kredi (`tools/ses-harcama.jsonl`, `art/ses/NOTLAR.md`).
- karar: ajan — `ses-cakisma.js` Mystery senaryosu mod adını `mystery` diye sabit yazıyor; bu oyunda mod `mysterylot`. Araç kopyası
  (yalnız mod adı seçeneği eklenmiş, `--mysterymod mysterylot`) geçici klasörde koşuldu; tur kimliği `tools/ses-senaryo.json`. İstek
  `orkestra/istekler-kit.md`'ye yazıldı.
- karar: ajan — boşta durağan blok %27,6 çıktı (gökyüzü ve zemin düz renk, direkler, kasa, logo). Eklenenler: iki direğin tepesinde
  amber çekici tepe lambası, ışık huzmeleri 3,6 sn'de bir tur döner (çerçevenin arkasında, yalnız avluyu aydınlatır); direklerde ve kasada
  yavaş ışık parıltısı (3,4 sn); logo hafifçe nefes alır. Sonuç: 4 sn'de hiç kıpırdamayan blok %3,3, en kötü 1 sn %12,2 (bar dışı %11,2).
- karar: ajan — K2 madde 4 renk düzeltmesi: arka planın 22–68° sıcak tonları soluklaştırıldı (S ≤ 0,46, ton ve parlaklık aynı;
  `art/tools/varlik.py sahne`). Oyun ekranında koyu %6,4 (≤ %15), en büyük ton kutusu %33 (≤ %40), canlı %23,7
  (`orkestra/referans/bizim-fark-olcum.py`, `qa/sef/02-bosta-tahta.jpg`).
- karar: ajan — ses çakışması: üst üste dönen makaralarda `anticipation` döngüsü tek döngü kalır (makara sonu durdurmayı 450 ms erteler,
  sonraki makara iptal eder); `land_high` en çok 3 kopya. `ses-cakisma` taban/mystery/mystery-slam/bonus/buyuk: ihlal yok.
