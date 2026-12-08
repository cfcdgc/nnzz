# AB39 Teeter Snacks: G0 eğlence kapısı (Aşama A, 4 Aralık 2026)

Ölçüt: `studio-kit/arastirma/BURST-YENI-YOL-2026-12-04.md` G0 (8 madde, geçme 7/8). Prototip `game/proto.html` (gri kutu,
1280×720), ölçüm `tools/proto-olc.js` → `qa/proto/sure.json` (mod başına 2.000 doğal tur, shake 300; tur süresi prototipin kendi
zaman çizelgesinden), kareler `qa/proto/*.jpg` (150 ms aralık, 8 vitrin turu), kontak tabakası `qa/proto/tabaka.jpg`.
Kör oyuncu: kuralları okumamış bir Sonnet ajanı, `tools/kor-oyna.js` ile 62 tur, kareleri `qa/kor/`.

**Sonuç: 8/8 (1. ve 5. maddede çekinceyle).**

| # | Madde | Sonuç | Kanıt |
|---|---|---|---|
| 1 | Yazı okumadan 3 sn'de ne yapılacağı anlaşılır | GEÇTİ (çekince) | Kör oyuncu VEND'i ve raf seçimini ilk ekranda buldu (`qa/kor/ilk.jpg`, `selA.jpg`). Anlamadıkları: SHAKE el ilanı ve kartlardaki STICKS noktaları → Aşama B'de piktogram (TASARIM §Aşama B 3a). K2'de el ilanı zaten tekme+otomat çizimi. |
| 2 | Seçim görünür bir şeyi değiştirir | GEÇTİ | Raf seçimi sahnede: seçili raf parlar, etiketleri büyür, kart ve kod değişir (`qa/proto/00-ilk-ekran.jpg` ↔ `01-goldrow-secili.jpg`). 1/3/5 para spiral sayısını değiştirir (`f-candy5-*`). |
| 3 | Turların ≥ %60'ında ≥ 0,5 sn okunur yaklaşma | GEÇTİ | `sure.json` windowOk: her modda %100 (sallanma penceresi 0,35–1,05 sn + kalkış 0,85 sn). |
| 4 | Turların ≥ %20'sinde kıl payı görünür | GEÇTİ | `sure.json` near: soda1 %68,3, chips1 %33,8 (en düşük), candy1 %85,8, goldrow1 %96,9; 3/5 parada %72–100. Kıl payı = paket > 30° eğilip asılı kalır ya da çatı kutusu sallanır (`b-soda1-stuck-*`, `c-soda1-kick-*`). |
| 5 | Ortanca ≤ 3,5 sn, %90'ı ≤ 6 sn; kör oyuncu 50 turda sıkılmaz | GEÇTİ (çekince) | soda1 ortanca 2,63 / p90 3,30; bütün 1 paralı modlar ≤ 3,01; 5 para ortanca 4,32–4,92, p90 ≤ 5,67; shake 4,69. Kör oyuncunun ortancası 3,33 sn. Sözü: 50 tur için sıkıcı değil ama 2–3 turdan sonra hareket tekrar ediyor → Aşama B'de 3–4 sallanma karakteri (TASARIM §Aşama B 3b). Ortanca 3,5'i yalnız 3/5 para aşıyor; BURST-YENI-YOL §6 kuralı "çoklu adet üst üste biner, 5 adet ≤ 5 sn" (5 para ortancası 4,32–4,92). |
| 6 | Kazanç nesneyle gösterilir | GEÇTİ | Paket tepsiye düşer, tepside büyür, etiket damgası basılır; dump'ta paket akar, bilette altın bilet fırlar, NIGHT SHIFT'te kutu düşer (`a-*`, `d-*`, `e-*`, `h-*`). Kör oyuncu da böyle anlattı. |
| 7 | Slot sözcüğü yok | GEÇTİ | Ekran metinleri: VEND, SHELF adları, STUCK/DROP/KICK/DUMP/GOLDEN TICKET, NIGHT SHIFT, SHAKE. `grep -i slot game/proto.html`: yalnız iç değişken adlarında (`slotX`, `o.slot`), ekrana yazılan metinde yok. |
| 8 | Bar BURST-BAR-SPEC'e uyar, fiil düğmesi en büyük kontrol | GEÇTİ | Hap 640×58, alt 14, VEND 200×46, 1/3/5 seçici 3 × 40×30, hapın üstü 40 px boş (prototip sabitleri `PILL`, `VERB`, `SEG`; makine alt kenarı MBOT=606 ≤ 608). Kör oyuncunun "seçici barda değil" sözü spec'in kendisi (raf sahnede, adet hapta). |

## Kör oyuncunun özeti
`KÖR: a=K b=E c=E d=E e=K f=E g=H h=K` (a/e/h kısmen, g hayır: SHAKE ilanı). 62 tur, 56 turda 6 tekme gördü. "Tepsi dolunca ödül"
önerisi yapılmadı: turlar arası metre yasak (BURST-YENI-YOL §7). karar: ajan.

## Doğrulanmayanlar
Kör oyuncu insan değil. Süreler başsız tarayıcıda manuel saatle ve zaman çizelgesinden; gerçek tarayıcıda kare hızı ölçülmedi. Ses yok.
