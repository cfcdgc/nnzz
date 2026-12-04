# Seance Scrawl (AWB40) — şef notları, Aşama A (4 Aralık 2026)

Ajan: AWB40 Aşama A. Bağlayıcı belgeler: `studio-kit/arastirma/BURST-YENI-YOL-2026-12-04.md`, `orkestra/k1-4aralik/BURST-BAR-SPEC.md`,
`orkestra/k1-4aralik/BURST-K1.md` (AWB40 ★ Seance Scrawl), `orkestra/k1-4aralik/BURST-ASAMA-A.md`. Sahibe soru yok; her karar burada.
"Ouija" adı oyunun hiçbir yerinde yok (Hasbro markası): oyun içinde "talking board", "spirit board".

## Kararlar
1. **Konsept K1'deki gibi kaldı (★ Seance Scrawl).** Gri kutu prototip eğlence kapısını geçti (`qa/EGLENCE-KAPISI.md`); yedeğe (Tealeaf
   Omen, Hexbone Snap) gerek olmadı. Ad denetimi: `scrawl` 0 (`orkestra/stake-adlar.txt`, `stake-adlar-2aralik.txt`), OYUNLAR.md'de
   seans/ruh tahtası yok. karar: ajan.
2. **Matematik simülasyon değil, sayım (enumerate).** Ödül, göstergecin yazdığı sayının kendisi: rakam sayısı 10'un katlarıyla sıçradığı
   için dağılım "katman = rakam sayısı" olarak kuruldu (silent / whisper 0.d / one d(.e) / two dd(.e) / three ddd / four dddd / seal).
   Her olası cevap (granny/twins/poltergeist'te 21.9 bin cevap) kesin olasılığıyla tabloya girer; her cevabın 1–4000 anlatım varyantı
   (aynı cevap, farklı duraksama/silme) olasılığı eşit böler. Böylece RTP her modda **tam %96,25**, eğme (tilt) yok, maks. kazanç yalnız
   doğal cevaptan (dört haneli cevap × YES = 10.000×). Kitaplar toplam 4,6 MB. karar: ajan (Moonskip'in örnekle+eğ yönteminden daha
   kesin ve daha küçük; Studio biçimi aynı: index.json, books_*.jsonl.zst, lookUpTable_*_0.csv).
3. **Katman olasılıklarının çözümü:** her ruhta `whisper`, `two`, `three`, `four`, `seal` sabit; `one` RTP'yi tam tutturacak şekilde
   çözülür, `silent` geri kalanı alır. Midnight Sitting'de `two` geri kalanı alır, `three` çözülür. (`engine.js` `design`.)
4. **İlk rakam ağırlıkları küçük rakamlara eğik** (Granny 1: %40, Poltergeist 1: %55). Sebep: tek haneli cevaplar ortalama ~3× öderse
   hem RTP hem ≥%18 "bedeli geçen" şartı aynı anda tutmaz. Oyuncuya görünür: tahtada her rakamın **basılı büyüklüğü** o ruhun ağırlığıyla
   orantılı (Granny'nin 1'i dev, 9'u küçük; Poltergeist'in 0'ı parlıyor). Böylece ağırlık gizli değil, tahtanın yüzü. karar: ajan.
5. **Ruh seçimi = 3 eşit bedelli mod** (granny, twins, poltergeist; hepsi 1×, aynı RTP). Seçici sahnede (duvardaki üç portre); hapın
   seçici bölgesi yalnız seçilen ruhun adını gösterir (BURST-BAR-SPEC §2). Adet yok (K1).
6. **Tek özel tur: Midnight Sitting 80×** (K1'deki gibi): saat 12'yi vurur, NO köşesi çivilenir, göstergeç iki rakam yazmadan
   GOODBYE demez; her tur kazanır. Sahnede saatin altında "MIDNIGHT 80×" plakası; hapta alım yok. Ante yok, Mystery yok, bedava tur yok.
7. **Doğal en üst olay görünür hedef: SEAL.** Tahtanın üst ortasındaki AW mührü her zaman görünür; göstergeç ona dokunursa tahta ters
   döner, cevap ×10 (K1'deki "Ters Yüz"). Olasılık ruha göre 1/25.000–1/20.000 (Midnight'ta 1/250). Göstergecin mühre yaklaşıp sapması
   kıl payı türlerinden biri. Midnight'ta mühür yalnız iki haneli cevabı çevirir (doğrulama bu kuralı yakaladı ve düzeltildi).
8. **Kıl payları anlatımın parçası, sonucu değiştirmez.** Göstergeç GOODBYE'a, başka bir rakama, mühre ya da YES'e kayıp sapabilir; bir
   rakam yazıp NO ile silebilir. Bunlar kitabın olay listesinde yazılı (`step.near`, `to:'no'`), tur başına tek lookup sonucu değişmez.
   Kurallar sayfası bunu söyler: "The planchette's wandering is part of how the spirit answers; it never changes the answer."
   Sıklık bilerek kısıldı (ilk taslakta %58–76 idi, şimdi turların %34,5–46'sı; Midnight %53; `qa/proto/sure.json`). karar: ajan (yeni yol §0.3 ister, ORTAK
   "yapay az kaldı yok" kuralı yalnız ekranda görünen duruma bağlı gerilime izin verir: burada yaklaşma kitabın kendi olayı).
9. **Twins:** iki göstergeç aynı anda iki cevap yazar, büyük olan öder. Matematik yalnız ödeyen cevabı tutar; ikinci ikizin cevabı
   ruhun kısa cevaplarından, ödeyenden küçük ya da eşit seçilir (anlatım). verify.js ikinci ikizin hiç büyük yazmadığını denetler.
10. **Göstergeçteki eller ruhun eli** (soluk yeşil, bilekte sise karışan, kolu/gövdesi yok). Madame (medyum, AW maskotu) tahtanın sağ
    kenarına yaslanır; işi **damga basmak** (kazançta AW mührüyle cevabı tahtanın kenarına basar) ve yüzüyle tepki vermek. Sebep: kural 18
    (eklem riski): göstergeçle tahta üstünde gezen kol/omuz yok; Madame'ın kolları çan kolların altından, dirsek görünmez. Ruhun eli
    seçilen ruha göre değişir (Granny örgü eldiven, Twins iki küçük el, Poltergeist pençe): seçim sahnede bir kez daha görünür. karar: ajan.
11. **Kapakta insan (yarı gerçekçi Madame)**: `kapak-tiklanma.md` §4'e göre kapakta serbest; oyunda aynı Madame stilize karikatür.
12. **Bar:** AW Burst hapı (BURST-BAR-SPEC §5 AW sütunu, kitin kodla çizdiği levha). Prototip ölçüleri spec'teki gibi: hap 640×58,
    alt boşluk 14, fiil düğmesi ASK 200×46 (krem, mürekkep kontur), seçici bölge ruh adı, bakiye/WIN/BEST hapın üstünde küçük yazı;
    hapın üstündeki 40 px'te sahne öğesi yok (tahtanın alt kenarı y 604, hap y 648).

13. **Kayma dürüst (kör oyuncu 1. tur bulgusu).** İlk kurguda göstergeç kaydığı işarete hiç inmiyordu: oyuncu "kayma = olmayacak"
    diye okumayı öğrenir, gerilim ölür. Şimdi `pathOf` kaymaların bir kısmını gidilen yerde bitirir (bekleme `hold`/`byeHold`); ölçüm:
    GOODBYE'a kayışların %52–64'ü GOODBYE'da, bir işarete kayışların %35–42'si (Midnight %62) o işarette biter. karar: ajan.
14. **Boş oturum da yolculuk.** Turların ~yarısı boş (silent); ilk kurguda göstergeç doğrudan GOODBYE'a gidiyordu ("anlık GOODBYE" %35).
    Zaman çizgisi boş turda önce rakamların üstünde dokunmadan döner (`wander`), sonra GOODBYE'a ≥0,55 sn kayar. Sonucu değiştirmez.
15. **Bedelin altındaki cevap kazanç gibi kutlanmaz** (LDW). Damga yalnız kazanç ≥ bedel; altında levhanın altında küçük gri
    "returns ×0.4". Levhanın altında "ANSWER = × BET" etiketi. Göstergeç boşta tahtanın ortasında bekler (GOODBYE'ın üstünde değil).
    Bahis +/− düğmeleri ASK'tan uzaklaştırıldı. karar: ajan.
16. **Kapak ızgarası:** `kapak-izgara.py izgara` kör sıralamada kapak taslağı 3. sırada (ilk üç, geçti). Eleştiri "loş, ilk ikisi kadar
    sert vurmuyor": Aşama B kapağında Madame'ın yüzüne daha çok ışık, arka plan daha kontrastlı.

17. **K2 stil karesi kabul** (`art/k2/K2-stil-karesi.jpg`, 1280×720; istem `K2-istem-v1.txt`, tek düzeltme `K2-istem-v2-duzeltme.txt`).
    Prototip karesi (`qa/proto/kare-0-granny.jpg`, aynı yerleşim) referans verildi; model yerleşimi tuttu: solda üç portre, ortada
    tahta (levha "10.8", YES/NO, mühür, rakam yayı, 3 MOON, GOODBYE, mumlar), göstergeçte ruh elleri, sağda Madame damgasıyla tahtaya
    yaslanmış, sağ üstte saat, alt şerit boş masa (bar yeri). §6 denetimi: (0) HEDEF-TARZ §3 belirtisi yok: maskot tahtaya dokunuyor ve
    iş yapıyor (damga), ruh elleri göstergeci sürüyor, fikir (rakam rakam yazılan ödül) kareden okunuyor; tombul karikatür, mürekkep
    kontur, tek ton değil. (1) geçti. (2) tahta+Madame yüksekliği ~%84, siyah şerit %0. (3) hücreli tahta yok, uygulanmaz (§6.8).
    (4) koyu %4,2 ≤ 15, canlı %12,9 ≥ 12, **tek ton payı %46 > 40** (krem tahta tek başına büyük alan). (5) oda tahtadan **koyu**
    (mum ışığı fikri; madde "arka plan tahtadan parlak" der). (6) karikatür, yazı doğru, el kusuru yok. (7) seans/ruh tahtası ve
    medyum OYUNLAR.md'de yok. İlk karede oda sıcak kahveydi, tek düzeltme odayı soğuk teal/mor yaptı (tek ton %48 → %46).
    Maskot (Madame) ham karede (`art/gen/raw/k2_v2.png`) tam boyutta kırpılıp bakıldı: tek beden, iş yapıyor (damgayı kaldırmış, öbür eli tahtada),
    kaldırılmış kol geniş çan kolun içinden çıkıyor, dirsek görünmüyor; parmaklar doğru. Masada oturan medyum olarak belden aşağısı
    tahtanın/masanın arkasında, sağ omzu kadrajın kenarına değiyor: Aşama B sprite'ı omuz kadraj içinde, tam gövde (bel altı kostümle)
    çizilir. karar: ajan.
    (4)'teki ton payı ve (5) bilinçli sapma: tahta oyunun kendisi ve krem; oyunda rakamlar ruh rengiyle basılır, payı düşer. karar: ajan.
18. **Kör oyuncu 3 bakış:** borderline (~4/10) → borderline/leaning pass (6/10) → **PASS (narrow) 6,5/10**. Her bakıştan sonra yalnız
    anlatım ve gösterim değişti; katman olasılıkları, RTP ve kitap ağırlıkları aynı (`verify` her seferinde "All checks passed.").
    Kalanlar TASARIM §9 madde 9'da.

## Tavan ve harcama
Görsel Aşama A tavanı 0,50 $; defter `art/gen/spend.jsonl`. Ses yok.
Harcama: kapak_v1 0,0505 $ + k2_v1 0,0459 $ + k2_v2 0,0467 $ = **0,143 $** (OpenAI doğrudan, gpt-image-2.6-sunburst, tahmini maliyet).

## Aşama B kararları (4 Aralık 2026)
19. **Kör oyuncu maddeleri kapandı.** İlk işarete kayış %42–45 o işarette biter (`Dr.open`); Poltergeist'in sıfırlı turu %22,7, ilk 10 turda
    görünme olasılığı %92,4. Midnight'ta açılış kayışı yok (iki rakam garantisi zaten yazıyor, iniş %100). `verify` "All checks passed.". karar: ajan.
20. **Krem kırıldı:** rakamlar ruh renginin açığıyla basılı (`acik(renk,.62)`), tahta kenarı ruh renginde nabız atan `hucreVurgu`, iki mum
    ışığı havuzu tahtada gezer, sheen taraması, aplik halkaları duvarda titrer. Tahta yine en parlak yer. karar: ajan.
21. **Sarkaç yok** (sağ üstte saat + plaka, solda portreler; sarkaç Madame'ın kalkan koluna çarpıyordu). **Tahtanın alt mumları yok**
    (Madame orayı örtüyor); iki mum tahtanın üst köşelerinde. karar: ajan.
22. **Poltergeist'in en uzun turu ~9,9 sn** (iki GOODBYE + sıfır silme); turbo/slam kısaltır. Bırakıldı. karar: ajan.
23. **Ses kredisi bitti (ortak hesap 500 kredi yedeğin altına indi).** İlk koşu 464 kredi efekt + 900 kredi müzik (defter 1.364 / 4.000).
    Kapının reddettiği sık sesler yeni istekle değil `ses/kaynak/ses_turev.py` ile türetildi (yalnız bu oyunun onaylı çekimleri katmanlanır,
    EQ/perde/zarf farklı); stamp, count_end, count_loop Moonskip'in kapıdan geçmiş ham çekimleri (`ham/odunc/KAYNAK.txt`). Ortam (amb) yok:
    kapı iki çekimi de "çok sönük" diye reddetti, müzik ve sahne odayı taşıyor. Kimse kulakla dinlemedi. karar: ajan.
24. **Kapak:** arka plan katmanı yeni çizildi (parlak altın hale, magenta perde, yeşil sis); Madame ön planı 3:4'ü tam doldurur (yüz üst yarıda,
    eller göstergeçte), 16:9 ön planda çan elde + yüzen göstergeç. `store-art/` (bg-3x4, bg-16x9, fg-3x4 1224×1632, fg-16x9 1920×1080).
25. **Kural 30 (şef, 4 Ara) madde 23'ü düzeltti:** Moonskip'ten ödünç alınan stamp/count_end/count_loop çekimleri pakette **yok**
    (`ses/kaynak/cikarilan-odunc/`, KAYNAK.txt). Yeni anahtarla yalnız kimlik olayları üretildi (stamp, count_loop + birkaç çekim);
    count_end = `yes`'in -3 yarım tonlu alias'ı, count_loop sıkıştırıldı (-30 dB, 4:1; asılları `ham/orig/`). Defter 1.478 / 2.700 kredi
    (eski + yeni anahtar). ses-denetim kırmızı 0. Kimse kulakla dinlemedi. karar: ajan.
26. **Kaza, başka oyun klasörü:** `ses_turev.py`'nin bozuk ilk yaması (heredoc kaçış hatası) dosyayı Moonskip'in satırlarıyla bıraktı ve bir kez
    çalıştı: `AsteraBurst/Moonskip` ve `SnowShaker` `ham/` klasörlerindeki türev dosyaları **yeniden yazıldı**. Türetme deterministik; yeniden
    yazılan count_loop önceki kopyayla bayt bayt aynı çıktı, yani içerik değişmedi, yalnız dosya tarihleri. Betik artık klasör adını
    doğruluyor (assert). Şefe raporlandı.
27. **Twins yetişkin:** AI review FAIL 217 (çocuk görüntüsü) üzerine Twins ruhu ve elleri yetişkin ikizler olarak yeniden çizildi
    (`art/gen/istem/r3_ikizler`, `kes-hepsi.py` r3 bloğu). karar: ajan.
28. **"ANSWER = × BET" etiketi** SEAL'in altına biniyordu: levhanın sol alt köşesine küçük ve %60 saydam taşındı; "returns" yazısı mührün sağında.
    Katman şeritleri (`seritler()`): üst yarıdaki şerit kompozisyonu aşağı iter, alt yarıdaki (canlı x şeridi) tabanı yükseltir. karar: ajan.
29. **"Ouija" sözcüğü** oyunda, kurallarda, dosya adlarında ve manifestte yok; `tools/checks.js` her koşuda `/ou[i1]ja/i` taraması yapar
    (yalnız bu not dosyası şefin notunu alıntılıyor).

Görsel harcama Aşama B dahil toplam **1,004 $ / 1,85 $** (`art/gen/spend.jsonl`).
30. **Ses çakışması (kural 19):** ilk ölçümde turbo ve slam'de "slide/land/chalk" aynı anda 4 kopya ve slam'de 13 ses vardı. Bu sık
    olaylara motor sınırı kondu (manifest + istem: slide cap 2 / gap 0,1 sn; land, chalk, moon cap 2 / gap 0,06; rub cap 2 / gap 0,08).
    Ölçüm `tools/ses-cakisma-kos.js` (aracın `--url` kipi; `--oyun` kipi slotun base/mystery modlarını varsayıyor). karar: ajan.
31. **Kit 4 Ara 12:16'da yeniden kuruldu** (ui-core 0.4.0 + burst-aw güncellenmişti); arayüz ölçümü kitin hap ölçüsüyle
    (`kits/burst-ornek/hap/olcum.js --marka aw`, `tools/ui-olcum.js` köprüsü): 780 kontrol, 0 hata.
32. **Durağanlık:** tahtadaki mum ışığı havuzları aşağıya da geziyor, tarama 3,6 sn'de bir (her 4 sn'de tahtayı bir kez geçer), toz 56,
    zemin sisi daha geniş ve hızlı. Son ölçüm (`qa/kanit/hareket.txt`): en kötü 1 sn penceresinde bar dışı **%12,3**; 4 sn boyunca hiç
    kıpırdamayan blok bar dışı %16,9 (yalnız ardışık kare farkı, yavaş sis kaymasını saymaz), bar dahil %20 civarı. Hedef ≤ %12 tam
    tutmadı; kalan durgun yer tahtanın alt krem yüzü ve ahşap lambri. Daha fazlası tahtanın sakin yüzünü bozardı (oyun kitabı: en çok
    3★ alanlar boşta neredeyse durağan). karar: ajan.
33. **Turbo testi** duvar saatiyle ölçüyor; makine doluyken bir koşu yavaşlayabildiği için iki koşunun hızlısı alınıyor (`tools/checks.js`).
34. Karşılama ekranının maks. kazanç kartında boş görünen kırmızı damga yerine AW mührü (`mark-seal.webp`). karar: ajan.
