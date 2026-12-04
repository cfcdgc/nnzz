# Seance Scrawl (AWB40) — G0 eğlence kapısı, 4 Aralık 2026

Kaynak: `studio-kit/arastirma/BURST-YENI-YOL-2026-12-04.md` §5 (8 madde, 7/8 gerekir). Gri kutu `game/proto.html`, zamanlama modeli
`game/proto-timeline.js`. Kanıt dosyaları: `qa/proto/sure.json` (model, 20 bin tur/mod, yayın ağırlıklarıyla), `qa/proto/oyna.json`
(başsız Edge'de gerçek saatle her ruhta 20 tur), `qa/proto/kare-*.jpg` + `qa/proto/tabaka.jpg` (kareler), `qa/proto/kor-tur-kaydi.txt`
(kör oyuncunun okuduğu 50 tur + 1 Midnight).

**Sonuç: 8/8 geçti. Fikir değişmedi (★ Seance Scrawl).** Kör oyuncu (ayrı ajan, kuralları ve tasarımı görmeden yalnız ekranda olanı
okudu) üç turda: 1. bakış "borderline", eğlence ~4/10 → 2. bakış "borderline, leaning pass" 6/10 → 3. bakış **"PASS (narrow)" 6,5/10**.

| # | Madde | Ölçü / kanıt | Sonuç |
|---|---|---|---|
| 1 | Yazı okumadan 3 sn içinde ne yapılacağı belli | İlk ekranda hapın sağında krem ASK (200×46, ekrandaki en büyük düğme), solda üç portre (seçili olan altın/mavi çerçeveli), ortada tahta ve göstergeç; ASK'a ya da Space'e basınca göstergeç hemen kalkar (0,28 sn). `kare-0-*.jpg`. Kör oyuncu 3 bakışta da "ne yapacağım" sorusu sormadı. | geçti |
| 2 | Seçim ekranda görünür bir şeyi değiştiriyor | Portre tıklanınca tahtanın yüzü değişir: Granny 3 MOON ve dev 1-2-3, Twins iki göstergeç ve bölünmüş levha, Poltergeist parlayan dev 0 ve iki GOODBYE; Midnight'ta NO çivilenir. `kare-0-granny/twins/poltergeist.jpg`. Kör oyuncu: "board layout yes, behaviour still weak" (kişilik farkı az okunuyor; Aşama B). | geçti |
| 3 | Turların ≥ %60'ında ≥ 0,5 sn okunur yaklaşma | Her turun sonu GOODBYE'a en az 0,55 sn'lik kayış (ortanca 0,55): **%100** (her ruhta, `sure.json approachAtLeast05`). Her rakam öncesi 0,4–0,7 sn kayış. | geçti |
| 4 | Turların ≥ %20'sinde kıl payı | Granny %34,5, Twins %46, Poltergeist %36,7, Midnight %39,7 (`sure.json nearMissPct`): GOODBYE'a kayıp sapma, rakama/YES/NO'ya kayıp sapma, NO ile silinen rakam. Hepsi kitabın olayı (`step.near`, `to:'no'`), sonuç değiştirmez. Kayma dürüst: GOODBYE'a kayışların %52–64'ü GOODBYE'da biter. | geçti |
| 5 | Ortanca ≤ 3,5 sn, %90'ı ≤ 6 sn, 50 tur sıkılmadan | Model ortanca/p90: Granny 2,35/3,99, Twins 2,44/3,91, Poltergeist 2,11/3,97, Midnight 3,48/4,99; ≤ 6 sn payı %98,2–99,6. Başsız Edge gerçek saat: bkz. aşağıdaki "başsız ölçüm". Kör oyuncu: "I'd finish them. Rounds are 1.6–5.3 s." | geçti |
| 6 | Kazanç nesneyle | Cevap levhaya tebeşirle yazılır (sayı = kazanç), bedeli geçince Madame AW damgasını tahtanın kenarına basar (≥10× altın). Bedelin altındaki cevap damga almaz, levhanın altında küçük gri "returns ×0.4" (LDW kutlaması yok). "+×0,1" belirteci yok. | geçti |
| 7 | Slot sözcüğü yok | `game/proto.html` ve `proto-timeline.js`'te spin/reel/scatter/free spins/wild/bonus/Mystery/payline/slot taraması: oyun metninde 0 (tek eşleşme "lives", kod yorumu). Fiil ASK, özel tur "MIDNIGHT 80×". | geçti |
| 8 | Bar `BURST-BAR-SPEC.md`'ye uyuyor, fiil en büyük kontrol | AW hapı 640×58, y 648, alt boşluk 14; fiil ASK 200×46 krem; seçici bölge ruh adı; bakiye/WIN/BEST hapın üstünde küçük yazı; hapın üstündeki 40 px'te sahne öğesi yok (tahtanın alt kenarı y 604). Bar içinde en büyük kontrol ASK; sahnedeki portreler (180×148) seçici nesne, bar kontrolü değil. | geçti |

## Kör oyuncu turları ve yapılan düzeltmeler
1. **1. bakış (borderline):** kayma her zaman ters işaret veriyordu (kayılan yere hiç inilmiyordu); boş turların %35'i anında GOODBYE;
   bedelin altındaki cevap damgalanıyordu; ASK + düğmesine biniyordu; göstergeç boşta GOODBYE'ın üstündeydi; çarpan anlaşılmıyordu.
   → dürüst kayma (`hold`, `byeHold`), boş turda `wander`, gri "returns", düğme yerleri, bekleme noktası (640,410), "ANSWER = × BET".
2. **2. bakış (borderline, leaning pass):** SEAL'e kayış çok, inişi hiç yok (yem gibi); açılış dönmesi kaybı 1 sn önceden söylüyor;
   Midnight'ın "returns ×20.2" sonucu 80× bedelin yanında yanıltıcı; ruh kişilikleri sonuçla uyuşmuyor.
   → SEAL'e kayış ~%1'e indi (sonda YES/NO'ya kayış), açılış dönmesi cevaplı turların ~%45'inde de var, Midnight "returns $20.20 of
   the $80 paid", Poltergeist'in kayılan/silinen fazladan rakamı sık 0, portre yazıları sonuca uyduruldu ("small answers, many
   decimals", "answers less, writes long"). Midnight anlatımı kısaldı (ortanca 3,92 → 3,48 sn).
3. **3. bakış: PASS (narrow), 6,5/10.** Kalan (Aşama B'ye): açılışta bir rakama kayış 10'da 1 iniyor, ortadaki kayışlar 3'te 3
   (öğrenilebilir küçük ipucu; açılış kayışının iniş oranı %30–50'ye çekilmeli); Poltergeist'in 0 sevgisi ilk 10 turda görünmeli;
   50 turda en büyük kazanç ×12 (matematik: Granny ≥100× 1/3.698).

## Başsız ölçüm
`tools/proto-oyna.js` (kit `cdp.js` sırası, başsız Edge, `game/proto.html` file://, yayın paketinden kitaplar): her ruhta 20 tur,
portreye tıklayıp Space ile. Gerçek saat ortanca / en uzun: Granny 2,13 / 5,06 sn, Twins 1,96 / 3,98 sn, Poltergeist 2,52 / 4,07 sn;
planlanan süreden ortalama sapma ≤ 0,005 sn (tarayıcı modelin süresini birebir oynuyor), konsol hatası 0. Elle saatle kare şeridi:
Granny 7290 (24 kare), Twins 5086 (7), Poltergeist 12642 (13) + açılış ve Midnight onay kareleri → `qa/proto/kare-*.jpg`, tek kontak
tabakası `qa/proto/tabaka.jpg`. 20 turluk örnekler küçük; ortanca ölçütü için 20 bin turluk model (`sure.json`) esas alındı.
