# AWB41 Foldwing Airmail: G0 eğlence kapısı (gri kutu, 4 Aralık 2026)

Ölçüt: `studio-kit/arastirma/BURST-YENI-YOL-2026-12-04.md` §5. Bu dosya aynı zamanda `qa/g0.md` yerine geçer.
Kanıt dosyaları `qa/proto/` altında:
- `tabaka.jpg`: 24 kare;
- `kare-v2/`: 66 kare;
- `sure-dagilim.json`: motor ve çizelgeden 10 mod;
- `kayit.json` ve `kayit-gercek-saat.json`: başsız tarayıcıda 60 gerçek saat turu, 10 turbo turu, girdi denetimi;
- `kor-oyun-log.txt`: 50 turun metin dökümü.

**Sonuç: 7/8 geçti** (5. madde kısmen kaldı). Fikir değişmedi, sanata ve matematiğe geçildi. Karar: ajan.

| # | Ölçüt | Puan | Kanıt |
|---|---|---|---|
| 1 | 3 sn'de ne yapılacağı belli | GEÇTİ | İki kör oyuncu da ilk bakışta FLY'ı en belirgin kontrol, "uçağı fırlat, göze girsin"i amaç olarak okudu (`tabaka.jpg` ilk kare). İkinci oyuncu duvardaki sayıların çarpan olduğunu bir tur izleyince anladı. |
| 2 | Seçim ekranda görünür bir şeyi değiştiriyor | GEÇTİ | Katlamanın kendi duvarı var (`engine.js WALLS`). DART'ta üst sıra ×10–×25, GLIDER'da ×40–×150, STUNT'ta ×150–×500. Seçim değişince pirinç etiketler tambur gibi döner (`kare-v2/0-cevir-*`). Seçili uçak tepsiden kalkar, kesik çizgili yol yeniden çizilir. Kör oyuncu 2: "seçim bir risk ayarı ve bu anlamlı", ama "uçuşa etkim yok". |
| 3 | Turların ≥%60'ında ≥0,5 sn okunur yaklaşma | GEÇTİ | Bütün modlarda %100 (`sure-dagilim.json approachAtLeast05sPct`). İnişte 0,55 sn yalpalama, düşüşte 0,6 sn irtifa kaybı, Air Mail'de 0,45 sn tırmanış. |
| 4 | Turların ≥%20'sinde kıl payı | GEÇTİ | Gevşek tanım (iniş komşusu daha değerli ya da çerçeveye çarpma): tek mektupta %47,8–57,5, 3 ve 5 mektupta %85–98. Sıkı tanım (komşu ≥2 kat ve ≥1×, ya da ≥1× değerli gözün çerçevesine çarpma): DART %18,6, GLIDER %29,8, STUNT %21,1. Komşu göz eşit olasılıkla seçilir. Iskanın hedeflediği göz iniş olasılıklarıyla seçilir (aşağıdaki düzeltme). |
| 5 | Ortanca ≤3,5 sn, %90 ≤6 sn, kör oyuncu 50 turu sıkılmadan bitirir | **KISMEN KALDI** | Süre geçti. Ortanca: DART 2,8, GLIDER 3,1, STUNT 3,25, Express 3,27 sn. En uzun p90 stunt5'te 5,0 sn, en uzun tur 5,31 sn. Gerçek saatte 60 tur: ortanca 3,11 sn, p90 3,51 sn. Turbo ortancası 1,27–1,49 sn. **Sıkılma kaldı:** kör oyuncu 1 yaklaşık 15. turda, kör oyuncu 2 aynı GLIDER-5 turlarının tekrarlandığı 8–15. turlarda sıkıldı. İkisi de animasyonu değil, kareleri ve metin dökümünü gördü. |
| 6 | Kazanç nesneyle gösteriliyor | GEÇTİ | Quill'in damgası göze iner ve değer mühürde basılır. Air Mail'de güvercin paketi getirir. Çoklu mektupta duvarın üstünde toplam posta mührü çıkar. "+×0,1" belirteci yok. Bedelin altındaki kazanç gri, bedeli geçen kırmızı damgalanır. |
| 7 | Slot sözcüğü yok | GEÇTİ | `game/proto.html` taramasında spin / reel / scatter / free spins / wild / bonus / mystery / lives / payline: 0 bulgu. Kullanılan fiiller: FLY, LETTERS, EXPRESS POST, SKIP. |
| 8 | Bar spec'e uygun, fiil en büyük kontrol | GEÇTİ | AW hapı 640×58, alt kenardan 14 px. Üstünde 48 px boş: tepsinin altı 600, hap 648. FLY 200×46 = 9.200 px² ile en büyük kontrol (tepsi uçağı 100×85 = 8.500 px²). Seçici 1/3/5, bahis ±, ikonlar küçük. Girdi denetimi temiz, sayfa hatası 0. |

## Kör oyuncu yorumları (iki ayrı sonnet ajanı, kod görmeden)
**1. tur** (eski duvar: üç katlama aynı değerleri gösteriyordu):
- 3 sn'de FLY anlaşıldı.
- Seçim yalnız istatistiği değiştiriyordu.
- ×0,2 gibi bedelin altındaki sonuçlar da kazanç gibi damgalanıyordu.
- 5 mektuplu turlar birbirini tekrarlıyordu.
- WIN ve BEST yazıları çok küçüktü.
- "Kostümlü slot" dedi.
- Güçlü yanlar: fiziksel his ve kıl payı.
- Sıkılma 15. turdan sonra başladı.

Bu turdan sonra yapılanlar:
- Katlamaya özel duvar ve etiket tamburu eklendi.
- Bedel altı kazançlar gri damgayla gösterilir oldu.
- Yanıltıcı olan "ulaşılabilir bölge" vurgusu kaldırıldı.

**2. tur** (yeni duvar, `tabaka.jpg` ve 50 tur):
- "Slot gibi değil; plinko ya da dart atma hissi veriyor, instant oyun olarak daha dürüst bir kimliği var."
- Güçlü yanlar: noktalı yay, uçağın dönüşü ve çarpması, karga damgası.
- Zayıf yan: üst sıraya giden uçaklar hep çerçeveye çarpıyor ve "hile gibi" görünüyor. Bedel altı kazançlar kayıp gibi acıtıyor.
- Önerisi: her mektuptan sonra "toplam / bedel" sayacı.

**2. turdan sonraki düzeltme (karar: ajan, kural 17):** Iskanın hedeflediği göz 30 göz arasından eşit seçiliyordu. Bu yüzden altın sıraya yönelip ıskalayan uçak, altın sıraya gerçekten inen uçaktan kat kat sık görünüyordu (GLIDER'da ıskaların ~%20'si, inişlerin ~%0,2'si). Bu yapay bir kıl payıydı. Artık ıska hedefi katlamanın kendi iniş olasılıklarıyla çekiliyor.

Iska hedefi satır payları (`engine.js playRound`), altın → alt:

| Katlama | altın | üst | yüksek | orta | alt |
|---|---|---|---|---|---|
| DART | %1,0 | %7,5 | %31,3 | %33,8 | %26,4 |
| GLIDER | %0,3 | %2,8 | %13,9 | %56,5 | %26,5 |
| STUNT | %0,3 | %1,8 | %10,1 | %18,6 | %69,2 |

Ödeme değişmedi, değişen yalnız görüntü alanları. `kor-oyun-log.txt` yeni motorla yeniden üretildi. `tabaka.jpg`, bu düzeltmeden önceki karelerden yapıldı: c-stunt-cerceve satırında görülen altın sıra çerçeve çarpması artık nadir.

## Aşama B'ye kalan (5. maddeyi kapatmak için)
1. Bedel sayacı: her mektuptan sonra hapın WIN alanı "toplam / bedel" gösterir, bedeli geçince renk değiştirir. WIN ve BEST okunur boyda olmalı.
2. 5 mektup tekrarı:
   - mektuplar farklı yaylardan kalkar;
   - vantilatör ve avize olayları görsel olarak ayrışır;
   - aynı göze ikinci iniş üst üste dizilir;
   - toplam mührü büyür.
3. Uçuşa etki hissi: seçili katlamanın kesik yolu uçuşun kendisiyle örtüşür. Rüzgâr ve avize sapması yolun üstünde görünür, böylece sapma "neden" sorusuna cevap verir.
4. G1'de (Aşama B sonu) aynı 8 madde ve yeni bir kör oyuncu yeniden uygulanır, bu kez animasyonlu kare şeridiyle.
