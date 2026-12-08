# Alligator Distillery (BG45, BunsGame) — tasarım, Aşama A

Kaynak: `orkestra/k1-4aralik/K1-SLOT.md` BG45 satırı; brif `SLOT-ASAMA-A.md`. Motor `engine.js` tek kaynaktır, olay listesi `math/OLAYLAR.md`,
sayılar yalnız `math/report.json` ve `math/verify.log`'dan. Ajan kararları gerekçeleriyle `SEF-NOTLARI.md`'de.

## 1. Tek cümlelik fikir
Louisiana bataklığında, kaçakçı timsah dev bakır imbiğin vanasını çevirir: basınç yükseldikçe imbiğin **gözetleme penceresi** (tahta)
büyür ve gösterge çarpanı tırmanır. Tahta imbiğin camıdır; timsah imbiğin sağ omzuna tırmanmış, sol pençesi çerçevenin tepesindeki pirinç
vana çarkında, kuyruğu arkadan inip sağ alttaki körüğü basar. Maskot tahtanın yanında durmaz, tahtayı çalıştırır.

## 2. Tahta ve düzen
- **7 sütun, pencere 7×6 → 7×7 → 7×8.** Çerçeve 7×8 için sabittir (hücre ~66 px, 1280×720'de iç alan ~462×528, çerçeve y ≈ 8 → 606).
  7×6'da üst iki sıra **perçinli bakır kapak plakasının** altındadır; kapak menteşesinden bir sıra kalkınca yeni sıra açılır.
  Tahta çerçevesi sallanmaz, yeniden ölçeklenmez (karar: ajan, `SEF-NOTLARI.md`).
- Küme ödemesi: aynı sembolden **5+ yan/üst-alt komşu**. WILD her kümeye katılır. Kazananlar kaynayıp gider (tumble), kalanlar düşer.
- Basınç göstergesi çerçevenin tepesinde ortada (×1 ×2 ×3 … ×500 kadranı), Heat termometresi çerçevenin sol kenarında (yalnız Bayou Proof
  ve Hundred Proof'ta görünür). Bahis barı kitin (Buns v3) barıdır, tahtanın altında boş pay bırakılır.

## 3. Semboller ve ödeme tablosu
Renkler K2 sembol sayfasından (`art/gen/raw/sembol_v1.png`). Ödeme bahsin katı; sütunlar küme boyu.

| Kod | Sembol | Renk | 5 | 6 | 7 | 8–9 | 10–12 | 13–16 | 17+ |
|---|---|---|---|---|---|---|---|---|---|
| H1 | XXX testisi | krem + kırmızı XXX | 0,60 | 1,00 | 1,50 | 2,50 | 5,00 | 12,00 | 30,00 |
| H2 | gelirci kasketi | kral mavisi + gümüş yıldız | 0,40 | 0,60 | 1,00 | 1,50 | 3,00 | 8,00 | 20,00 |
| H3 | ateşböceği kavanozu | limon yeşili | 0,30 | 0,50 | 0,75 | 1,10 | 2,20 | 6,00 | 15,00 |
| H4 | bakır boru | bakır turuncusu | 0,25 | 0,40 | 0,60 | 0,90 | 1,80 | 4,50 | 12,00 |
| H5 | mısır koçanı | altın sarısı | 0,20 | 0,30 | 0,45 | 0,70 | 1,40 | 3,50 | 10,00 |
| L5 | A | zümrüt | 0,15 | 0,25 | 0,35 | 0,50 | 1,00 | 2,50 | 7,00 |
| L4 | K | domates kırmızısı | 0,15 | 0,20 | 0,30 | 0,45 | 0,80 | 2,00 | 6,00 |
| L3 | Q | mor | 0,10 | 0,20 | 0,25 | 0,40 | 0,70 | 1,80 | 5,00 |
| L2 | J | pembe | 0,10 | 0,15 | 0,20 | 0,30 | 0,60 | 1,50 | 4,50 |
| L1 | 10 | gök mavisi | 0,10 | 0,15 | 0,20 | 0,30 | 0,50 | 1,20 | 4,00 |
| W | WILD, timsah rozeti | zeytin + pirinç | her kümeye katılır, kendisi ödemez | | | | | | |
| S | BONUS, pirinç buhar düdüğü | pirinç + kırmızı şerit | yalnız açılış düşüşünde, sütun başına en çok bir | | | | | | |

Kazanç = kümelerin ödemesi × **gösterge (proof)** × **Heat** (Heat yalnız iki bonusta; yoksa 1). Maks. kazanç 5.000×, ulaşılınca tur biter.

## 4. Ek bonus: Pressure Boil (katalog türü 9, genişleyen tahta)
- Ana oyunda ve bonuslarda **her 2 tumble'da bir** basınç bir çentik çıkar (One Jug'da her tumble'da). Çentik: kapak bir sıra kalkar
  (7×6 → 7×7 → 7×8), pencere doluyken yalnız gösterge bir basamak tırmanır.
- Gösterge merdiveni: ×1 ×2 ×3 ×4 ×5 ×6 ×7 ×8 ×10 ×12 ×15 ×20 ×25 ×30 ×40 ×50 ×75 ×100 ×150 ×200 ×250 ×500. İlk iki çentik sırayı açar
  (K1'deki ×1/×2/×3 açılışı korunur: 7×6 ×1, 7×7 ×2, 7×8 ×3), sonrakiler göstergeyi yükseltir.
- Ana oyunda spin bitince pencere 7×6'ya, gösterge ×1'e döner (durumsuz model: turlar arası sayaç yok).
- **Ekranda (saniye saniye, normal hız):**
  - 0,0 — ikinci tumble'ın son sembolü oturur; vana çarkı timsahın pençesiyle çeyrek tur döner (maskot `vana` olayı).
  - 0,2 — gösterge ibresi bir basamak sıçrar, iğne titrer; kapak plakasının kenarından iki yana buhar fışkırır.
  - 0,4 — kapak menteşesinden yukarı kalkar (0,35 sn, yaylı oturma); yeni sıranın 7 sembolü yukarıdan buharın içinden iner.
  - 0,9 — yeni sıra oturur, çerçeve perçinleri bir kez parlar; kazanç denetimi sürer.
  - Pencere doluysa yalnız gösterge sıçrar, imbik "fokurdar" (bakır çerçeve hafif şişip iner, tahta ölçeği değişmez).
- İmza olay sıklığı hedefi: ana oyun spinlerinin ≥ %8'i açılış spininde en az bir çentik (rapor: `pressureBoilOnOpeningSpin`).

## 5. Modlar ve bonuslar (BUNSGAME §4 mod seti + ek bonus)
| Mod | Etiket | Maliyet | Ne yapar |
|---|---|---|---|
| base | Base game | 1× | Normal spin |
| ante | Swamp Fire | 2× | Aç/kapa; BONUS sembolü daha sık |
| onejug | One Jug | 60× | Tek spin: kapak açık başlar (7×8, ×3), her tumble çentik; en az 12× öder (fiyatın %20'si, `topUp`) |
| fullboil | Full Boil | 104× | 3 BONUS bonusu, 10 bedava spin |
| bayouproof | Bayou Proof | 305× | 4 BONUS bonusu, 12 bedava spin, Heat termometresi |
| mystery | Mystery Jug | 270× | Satın alma spini; düşen BONUS sayısı sonucu gösterir (3 / 4 / 5). Kart, rulet, ortada levha yok |

Gizli bonus **Hundred Proof** (5+ BONUS; satılmaz, Mystery'den de gelir): 10 bedava spin, pencere 7×8 ve basınç 4 çentikte (×5) başlar,
Heat termometresi; en az 405× (= 1,5 × Mystery fiyatı, `mystery-ust-sonuc-tabani.md`) öder.

**Bonusta büyüyen şey (kural 24):**
- Full Boil: basınç ve pencere bonus boyunca **düşmez**, her bedava spinde birikir (7×8'e açılınca gösterge tırmanır).
- Bayou Proof: pencere her bedava spinden önce 7×6/×1'e **soğur**, ama **Heat termometresi** kalıcıdır: kazanan her küme +1, bonus sonuna kadar
  birikir; kazanç = ödeme × gösterge × Heat.
- Hundred Proof: ikisi birlikte (açık pencere + kalıcı basınç + Heat).
- Yeniden tetikleme: bedava spinde 2+ BONUS → +3 spin (toplam en çok 30).

**Bonus girişi (Full Boil, ekranda):** 0,0 üçüncü düdük oturur, üç düdük sırayla öter ve buhar çıkarır · 0,6 timsah vanayı iki elle tam tur
çevirir (iki kol kostüm altından kalkar) · 1,0 imbik titrer, kapak tamamen açılır, sahne kararır, "FULL BOIL" pirinç tabelası iner (kitin
bonus giriş kartı + oyunun resmi) · 2,2 dokununca kapanır, ilk bedava spin. Bayou Proof'ta tabela mint ay ışığında, termometre çerçevenin
soluna kayarak gelir; Hundred Proof'ta imbik kırmızı-sıcak parlar, gösterge doğrudan ×5'e sıçrar.

**Mystery Jug (ekranda):** satın alma spini normal bir spindir; 1. ve 2. sütunda her zaman BONUS düşer, kalan sütunlar beklentiyle
yavaşlar. Sonucu yalnız düşen BONUS sayısı gösterir (3 Full Boil · 4 Bayou Proof · 5 Hundred Proof), ardından o bonusun girişi.

## 6. Maskot: kaçakçı timsah (tek beden, tek kostüm)
Kostüm: hasır şapka, kıvrılmış kollu kareli flanel gömlek, tulum askısı, sırtta askılı çifte (sırt parçasına sabit). Kaldırılmış kol
gömlek kolunun **içinden** çıkar; omuz ve dirsek eklemleri kumaşın altında (kural 18, eklem denetimi Aşama B'de).

| Durum | Ne yapar | Tetikleyen olay |
|---|---|---|
| idle | Nefes, kuyruk ucu körüğün üstünde yavaş tıp tıp, göz kırpma, şapka hafif oynar | boşta |
| spin | Vana çarkına yaslanır, gözü tahtada | `reveal` |
| vana | Çarkı çeyrek tur çevirir | `boil` |
| anticipate | Kavanozu göğsüne bastırır, gözler büyür | 2 BONUS'tan sonra yavaşlayan sütun |
| react_small | Sırıtır, kavanozu kaldırır | `win` (< 2×) |
| react_big | Kuyrukla körüğe iki kez basar, şapkasını çıkarıp sallar | `win` ≥ 10× ya da gösterge ≥ ×10 |
| sad | Omuz düşer, burnundan kısa buhar | kayıp spin sonu (yalnız ara sıra, her kayıpta değil) |
| bonus | İki elle vanayı tam tur çevirir | `fsTrigger` |
| heat | Termometreye üfler, kırmızı çizgi yükselir | `heat` |

## 7. İlk 30 saniye
Ana oyunda açılış spinlerinin **%44,35**'inde (`math/report.json` `pressureBoilOnOpeningSpin`) en az bir
Pressure Boil olur: oyuncu ilk 3–4 spinde timsahın vanayı çevirdiğini, kapağın kalktığını ve tahtanın 7×7'ye büyüdüğünü görür.
Ayrıca ilk girişte karşılama ekranı (kit 0.4.x) üç kartta Pressure Boil, Heat ve Mystery Jug'ı oyunun kendi resmiyle gösterir.

## 8. Ses olayları listesi (Aşama B üretir; bu aşamada ses yok)
Sık çalanlara 3–5 çekim + perde oynaması + eşzamanlı çalma sınırı (kural 19).
- spin başlangıcı (imbik fokurdaması kısa), sütun inişi ×7 (cam üstüne tık, perde merdiveni), yavaşlayan sütun beklentisi (yükselen buhar ıslığı)
- küme kaynama/patlama (fokurdayan köpük, boy başına 3 kademe), tumble düşüşü
- **Pressure Boil:** vana gıcırtısı, gösterge ibresi tıkı (basamak başına perde yükselir), kapak menteşesi + buhar fışkırması, yeni sıra inişi
- gösterge ≥ ×10, ×100, ×500 özel vuruşları (kısa banjo/washboard vuruşu)
- WILD inişi (timsah hırıltısı kısa), BONUS düdüğü ×3 (her biri bir yüksek), bonus giriş melodisi
- Heat +1 (termometre cıvası tıkı), Bayou soğuması (buhar sönmesi), yeniden tetikleme (+3)
- One Jug açılışı (mantar tıpa patlaması), `topUp` ("kavanoz doldu" şıngırtısı)
- Mystery Jug: satın alma spini, 1–2. sütun düdüğü, beklenti (kural 28: `reveal`, `slam()`, `skip()` içinde `Ses().dur('anticipation', 0.08)`)
- kazanç sayacı (değişen parçalar), büyük kazanç, maks. kazanç, bonus sonu
- müzik: ana oyun (bataklık bluegrass, banjo + washboard, yavaş), bonus (hızlı), Hundred Proof (yoğun)
- ortam: cırcır böcekleri, kurbağa, uzakta tekne motoru; ateşböceği parıltısında hafif tını

## 9. Matematik (Aşama A sonucu)
Kaynak `math/report.json` (tam derleme, `fullBuild: true`, bütün `checks` true), `math/oynaklik.json`, `math/mystery-taban.txt`.
Derleme kayıtları: `math/build-ilk.log` (ilk tam derleme: paket 320,3 MB, tek FAIL `bookSizeWithinBudget`), `math/build-merge1.log`
(Full Boil + Mystery yeniden: 302,1 MB), `math/build-merge.log` (Full Boil yeniden: **297,2 MB**, hepsi geçti). Doğrulama `math/verify.log`: **"All checks passed."**, RTP %96,689966–96,690005 (CSV'den, mod başına), her kitap bağımsız yeniden oynatıldı.

| Mod | Maliyet | RTP | İsabet | Std (bahis) | Maks. | Maks. sıklığı | Doğal RTP | Eğme λ |
|---|---|---|---|---|---|---|---|---|
| base | 1× | %96,69 | 1/1,2 | **6,17** (≤ 7,5) | 5.000× | 1/3.453.248 | %96,93 | −0,0039 |
| ante (Swamp Fire) | 2× | %96,69 | 1/1,2 | 25,59 | 5.000× | 1/185.676 | %96,48 | 0,0027 |
| onejug (One Jug) | 60× | %96,69 | 1/1 | 223,55 | 5.000× | 1/2.188 | %94,04 | 0,0213 |
| fullboil (Full Boil) | 104× | %96,69 | 1/1 | 218,29 | 5.000× | 1/2.570 | %97,04 | −0,0052 |
| bayouproof (Bayou Proof) | 305× | %96,69 | 1/1 | 218,78 | 5.000× | 1/645.170 | %96,38 | 0,0147 |
| mystery (Mystery Jug) | 270× | %96,69 | 1/1 | 523,43 | 5.000× | 1/240 | %95,12 | 0,0387 |

- **Ek bonus (Pressure Boil) sıklığı:** ana oyunda açılış spinlerinin **%44,35**'inde en az bir çentik (iki çentik %9,57); ante %43,93.
  Gösterge ≥ ×10 ana oyunda 1/3.280 spin, ≥ ×100 1/56.703.
- **Bonus sıklığı (base):** Full Boil 1/1.912 · Bayou Proof 1/52.952 · Hundred Proof 1/884.796. Ante: 1/108 · 1/3.471 · 1/63.833.
- **Bonusta büyüyen şey:** Full Boil bonuslarının %99,6'sında en az bir çentik (ortalama 8,6; %59'unda 8+), Bayou'da Heat her bonusta
  (ortalama 37,3), Hundred'da çentik ort. 5,4 + Heat 26,5. Yeniden tetikleme payı Full Boil %41, Bayou %47, Hundred %40.
- **One Jug (tek spin):** en az **12×** (= fiyatın %20'si); p10 12×, medyan 21,15×, p90 85,65×; tamamlama (`topUp`) payı %28,6.
- **Mystery Jug:** Full Boil %60 / Bayou %32 / Hundred %8 (boş yok, 1–2. sütunda BONUS 39.740/39.740 kitapta). Hundred min 405×,
  p10 405,15× (≥ 1,5 × 270), fiyat altı %0. Full Boil sonucu fiyat altı %94,6, Bayou %57,4 (`mystery-taban.txt`).
- **Risk:** P(≥5.000×) Mystery %0,417, One Jug %0,046, Full Boil %0,039 (sınır %1); ETL>40× en çok 0,39 (ante; sınır 0,8);
  CVaR/maliyet en çok 52,6 (ante; sınır 700).
- Paket 297,2 MB (sınır 300). Kitap: base 186.659, ante 186.845, onejug 94.649, fullboil 26.508, bayouproof 25.918, mystery 39.740.

## 10. Aşama B'ye yapılacaklar
1. `node studio-kit/kits/tools/kit-kur.js` (Buns, `--tam`): bu aşamada **çalıştırılmadı**; `game/` şablonun olduğu gibi.
2. Sayfa üretimi (kalan bütçe 1,644 $): sembol kesimi (hücrenin %86'sı), arka plan (K2'den sade: selviler düz blok, ayrıntı oranı < 0,85),
   imbik çerçevesi 7×8 sabit + **ayrı kapak plakası sayfası** (perçinli bakır, menteşe çubuğu), basınç göstergesi ibresi ayrı, termometre,
   maskot kesimi (kol/omuz kumaş altında), bonus giriş tabelaları (Full Boil / Bayou Proof / Hundred Proof), kapak `fg-3x4/fg-16x9` + arka plan.
3. Koyu pikseli düşür: pencere zemini #17180F → bir ton açık (K2 koyu V10 %16,4; hedef ≤ %15).
4. Sahne: Pressure Boil akışı (§4), kapak kalkışı, Bayou soğuması, Heat termometresi, gösterge kadranı; olaylar `math/OLAYLAR.md`.
5. Maskot kuklası + `eklem-denetim` (kırmızı 0), tam boy dinlenme karesi.
6. Ses (≤ 4.000 kredi) §8 listesiyle; `ses-cakisma.js` taban/mystery/mystery-slam/bonus/buyuk ihlalsiz.
7. Karşılama ve alım ekranı (kit 0.4.x `oyun.giris`): üç kart Pressure Boil / Heat / Mystery Jug.
8. Kurallar ekranı: ödeme tablosu (§3), gösterge merdiveni, One Jug tabanı 12× ve Hundred Proof tabanı 405× yazılı.
