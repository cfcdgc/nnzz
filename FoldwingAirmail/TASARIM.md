# Foldwing Airmail (AWB41, AsteraWorks takımı, Burst) — tasarım

Bağlayıcı yol: `studio-kit/arastirma/BURST-YENI-YOL-2026-12-04.md`. Konsept: `orkestra/k1-4aralik/BURST-K1.md` "AWB41 ★".
Kurallar ve sayıların tek kaynağı `engine.js`; olay sözleşmesi `math/OLAYLAR.md`; matematik sonuçları `math/report.json`.

## §Fikir (B0)
**Tek cümle:** Gece, mum ve avize ışığındaki eski büyük postanede mektubunu kâğıt uçak yapıp dev pirinç **güvercinliğe** fırlatırsın;
uçak vantilatörün, avizenin arasından süzülür, iki göz arasında yalpalar ve bir göze girer; güvercinliğin tepesine tünemiş kuzgun
postane müdürü **Mr. Quill** uzun saplı pirinç damgasını o göze indirir.
- **Oyuncu ne seçer:** (1) **katlama** = mod, sahnede tepsideki üç kâğıt uçaktan biri (DART / GLIDER / STUNT, hepsi 1×, aynı RTP);
  seçince duvarın değer etiketleri o katlamanın kartına döner ve mürekkep noktalı uçuş yolu değişir; (2) **mektup sayısı** 1 / 3 / 5 (bedel = adet × bahis), barın seçicisi.
- **Sonuç nereden okunur:** gözlerin üstünde basılı değerler (DART ×0,2–×25, GLIDER ×0,2–×150, STUNT ×0,2–×500) duvarın kendisidir; uçak duvara yaklaşırken iki göz
  arasında yalpalar (iki aday parlar), düşen uçak 0,6 sn önceden irtifa kaybeder, tavan penceresine tırmanan uçak Air Mail'i haber verir.
- **Doymuş alan değil:** kâğıt uçak + hedef duvarı; crash (çekilme yok), plinko/top atma (fizik yok, hedef duvarı ve yol çizgisi var)
  değil. En yakın rakipler: Aviamasters/Aviator (crash, çekilme), Slide On My Island (atış yeri = mod). Farkımız: değerli hedef duvarı
  baştan görünür, katlama yolu ve bölgeyi değiştirir, ödül AW damgasıyla basılır.

## Duvar (güvercinlik, 5 satır × 6 göz; her katlamanın kendi değer kartı) — `engine.js WALLS`
Seçili katlama değişince gözlerin pirinç etiketleri tambur gibi döner (0,3 sn) ve yeni değerler okunur. Değerler × taban bahis, soldan sağa.
| Satır (sınıf) | DART | GLIDER | STUNT (Express aynı) |
|---|---|---|---|
| 0 altın (gold) | 10 · 25 · 6 · 15 · 8 · 12 | 50 · 150 · 40 · 100 · 60 · 80 | 200 · 500 · 150 · 400 · 250 · 300 |
| 1 (top) | 3 · 5 · 2,5 · 4 · 2 · 3,5 | 8 · 20 · 6 · 12 · 7 · 10 | 25 · 80 · 20 · 50 · 30 · 40 |
| 2 (high) | 1,5 · 2 · 1,2 · 1,8 · 1,4 · 1,6 | 2,5 · 4 · 2 · 3 · 2,2 · 5 | 5 · 12 · 4 · 8 · 6 · 10 |
| 3 (mid) | 0,8 · 1 · 0,6 · 1,2 · 0,7 · 0,9 | 1,2 · 1,6 · 1 · 1,4 · 1,1 · 1,5 | 1,5 · 3 · 1,2 · 2,5 · 2 · 1,8 |
| 4 (low) | 0,3 · 0,5 · 0,2 · 0,4 · 0,2 · 0,3 | 0,3 · 0,6 · 0,2 · 0,5 · 0,4 · 0,4 | 0,2 · 0,5 · 0,3 · 0,4 · 0,2 · 0,6 |
| Tavan penceresi | Air Mail: güvercin paketi ×1.000 (%60) / ×2.000 (%30) / ×5.000 (%10); **×10.000 (airmax, maks.)** ayrı sınıf | | |
Satır içi göz ağırlığı (`RANK_W`): üst üç satırda büyük değere azalan (30/24/18/13/9/6), alt iki satırda neredeyse düz (20…13).
Büyük ve küçük değerler yan yana: iniş komşusu (yalpalanan göz) aynı satırdan **eşit olasılıkla** seçilir, büyüğe yönlendirme yok.
Iskada uçağın yöneldiği göz katlamanın **iniş olasılıklarıyla** seçilir (altın sıraya yönelen ıska, altın sıraya iniş kadar seyrek).

## Katlamalar (mektup başına sınıf olasılığı) — `engine.js FOLD`; kesin RTP/std/isabet `math/report.json`
| | ıska | low | mid | high | top | gold | Air Mail | ×10.000 | ortalama | std (1 mektup) |
|---|---|---|---|---|---|---|---|---|---|---|
| DART (düz, hızlı) | %17,1 | %22 | %28,0 | %26 | %6 | %0,9 | 1/90.000 | 1/3M | 0,9623 | 9,1 |
| GLIDER (süzülür) | %42,3 | %15 | %33,0 | %8 | %1,6 | %0,15 | 1/40.000 | 1/2,5M | 0,9622 | 12,5 |
| STUNT (takla, %85) | %64,7 | %24,5 | %6,6 | %3,5 | %0,6 | %0,10 | 1/20.000 | 1/2M | 0,9623 | 18,6 |
| Express Post (90×) | yok | %25 | kalan (%33,8) | %30 | %10 | %1,15 | 1/2.500 | 1/80.000 | | |
Ortalama ve std analitik (`letterMoments`); yayınlanan RTP %96,22 katman eğmesiyle tutturulur. Taban modu GLIDER (std 8–20 ve
isabet ≥ %35 kuralı ona uygulanır). STUNT tek mektupta isabet ~%35,3, bedeli geçen ~%11: "yüksek risk" katlaması, bilerek (karar: ajan).
Modlar (10): dart, dart3, dart5, glider, glider3, glider5, stunt, stunt3, stunt5 (bedel = mektup sayısı) + express (90×).
Tavan: tur toplamı 10.000×'e ulaşınca `wincap`, tur biter, kalan mektuplar uçmaz.

## Tur senaryosu, saniye saniye (1 mektup, GLIDER, iniş) — `game/proto-sched.js`
| Zaman | Aşama | Görüntü | Ses (Aşama B) | Sayı |
|---|---|---|---|---|
| 0,00 | Basış | FLY çöker; tepsideki seçili kâğıt uçak hafifçe kalkar | kâğıt hışırtısı + tok tık | bahis düşer |
| 0,00–0,25 | Kalkış | uçak tepsiden havalanır, büyür, burnu kalkar | "fwip" | — |
| 0,25–1,70 | Yolculuk | uçak yayı izler; vantilatör rüzgârı itebilir (%45), avizeye sürtünebilir (%20) | rüzgâr, pirinç tıngırtısı | kesik yol çizgisi |
| 1,70–2,25 | Yaklaşma (okunur pencere 0,55 sn) | uçak iki göz arasında yalpalar, iki aday göz parlar; Quill tepede o sütuna seker | gerilim tonu | iki aday değer |
| 2,25–2,40 | Karar | uçak göze girer, küçülür | kâğıt kayması | değer kesinleşir |
| 2,40–2,85 | Ödül | Quill'in damgası göze iner, kırmızı mühür değeri basar, göz oturum boyu mektupla dolu kalır | **damga** + kademe | WIN |
| 2,85–3,10 | Dinlenme | | | BEST |
Iska: zemin/sepet: uçak yolun %62'sinde irtifa kaybeder, 0,6 sn düşer (≈2,1 sn); çerçeve: hedef göze yaklaşır, 0,35 sn yalpalar,
çerçeveye çarpar ("bonk"), 0,55 sn düşer (≈2,9 sn). Air Mail: tavan penceresine tırmanır (0,5 sn önceden okunur), çıkar, 0,3 sn bekler,
güvercin paketle iner (1,1 sn), paket damgalanır (0,6 sn) ≈ 4,7 sn. STUNT taklası +0,2 sn.
3 / 5 mektup: 0,40 sn arayla üst üste; birden çok mektupta tur sonunda duvarın üstünde toplam posta mührü. Turbo 2,2×, SKIP 4×
(sonucu değiştirmez). STUNT taklası 0,2 sn (%85 olasılık). Ölçülen süreler (`qa/proto/sure-dagilim.json`): ortanca DART 2,8 / GLIDER 3,1 /
STUNT 3,25 / Express 3,27 sn; ×3 3,6–4,0; ×5 4,4–4,8 (p90 ≤ 5,0, en uzun 5,31). Turbo ortanca 1,27–1,49 sn (tek mektup).
Kazanç damgası: bedelin altındaki değer gri mühür, ≥ bedel kırmızı mühür. Kapı sonucu `qa/EGLENCE-KAPISI.md` (7/8).

## Özel tur: Express Post (90×, tek tur, başka bir eylem)
Sahnede tepsinin yanında kırmızı iple bağlı 5 mektup tomarı ve "EXPRESS POST 90×" etiketi; dokununca kit onay kartı.
5 uçak aynı anda (0,08 sn arayla) tomar halinde kalkar; **hiçbiri ıska değil, en az biri üst iki satıra ya da üstüne girer**; ×3'ler, tekrar yok.

## Doğal en üst olay (satılmaz, gizli değil)
Air Mail: tavan penceresi sahnede hep açık ve görünür (×1.000–×10.000 yazılı etiket kodla). STUNT seçilince pencereye kesik yol çizgisi.

## Oturum kaydı (yalnız görsel)
İnilen gözlerde mektup kalır (oturum boyu); bar hapında BEST. Kurallarda "does not affect results".

## Maskot: Mr. Quill (kuzgun postane müdürü) — Aşama B (şef notu 1, 4 Ara)
Kesme parça kukla (`game/assets/quill.json`, `Sahne.Kukla`): gövde (bacaklar dahil), baş, iki kapalı kanat (gövdenin **arkasında**, kökleri
kostüm kenarının altında), açık kanat (yalnız uçuşta, kapalı kanatların yerine). Boy: yatay 205 px, dikey 250 px (eskiden süs gibi küçüktü).
Her turda iş yapar (karar: ajan):
- **Yaklaşma:** pervaz boyunca hedef sütunun üstüne seker (`hop`), damga çubuğunu kaldırır (`raise`, tutulan durum).
- **İniş:** teleskop pirinç damga çubuğu göze iner (0,12 sn), kırmızı (≥ bedel) ya da gri (< bedel) posta mührü + mürekkep sıçraması, küçük sarsıntı.
- **Iska:** kanatlarını açıp omuz silker (`shrug`), başını sallar, iki tüy düşer, "huff" (0,9 sn'de bir kez).
- **Büyük kazanç** (altın sıra ya da ≥ ×10 mektup): güvercinlikten **uçarak iner**, iki aday gözün arasındaki pervaza konar, damgayı elle basar,
  "caw" (`caw`), sonra kendisi pervaza geri uçar. **Air Mail:** paketin yanına uçar, paketi damgalar.
- Boşta: nefes, bakış (uçağı gözüyle izler), 6–11 sn'de bir tüy düzeltme (`preen`). Katlama değişince de `preen`.

## Tur çeşitliliği (şef notu 3, 4 Ara) — `game/zaman.js`
Kör oyuncular 8–15. turda sıkıldı. Hepsi kitaptan türetilir (tur kimliği + mektubun kendi alanlarının özeti), tekrar oynatmada aynı görünür,
sonucu değiştiremez (göz/ıska/pencere uçak tepsiden çıkmadan kitapta yazılıdır):
- **Uçuş yolu biçimi** her mektupta: yay, dalga (S), tırmanma (tavana çıkıp dalış), alçak (yere yakın süzülüp kalkış), kanca (sağdan dönüş);
  katlamaya göre ağırlıklı (DART alçak/yay, STUNT dalga/kanca).
- Kitabın `graze` alanı → uçak **avizeye çarpıp seker** (tıngırtı, kıvılcım, avize sallanır, uçak döner, yolun ikinci yarısına sapar).
- Kitabın `gust` alanı → **vantilatör** hızlanır, rüzgâr çizgileri, uçak yolun ortasında itilir.
- **Rüzgâr anı** (turların ~%4'ü, Express'te yok): ilk uçaktan önce 0,5 sn salondan cereyan geçer: zarflar ve kâğıt topları uçar, avize
  sallanır, vantilatör coşar, Quill omuz silker; o turun uçakları hafif dalgalanır.
- Kurallar sayfası: "only change the flight on the screen; they never change a result".
Süreler (`zaman.js` ile 3.000 kitap): ortanca DART 2,8 / GLIDER 3,1 / STUNT 3,2 / ×5 4,7–4,85 / Express 3,27 sn; p90 ≤ 5,0; en uzun 5,71 (rüzgârlı ×5).

## Ses olayları listesi (Aşama B; kural 19: eşzamanlı sınır + en kısa aralık)
fly_press (3 çekim), takeoff (3), wind_loop yok (sürekli hışırtı yasak) → gust (3), chandelier_tink (3), wobble_tension (2),
slide_in (3), stamp (5, sık: aynı anda en çok 2, aralık ≥ 90 ms), miss_floor (3), basket (3), bonk (3), skylight_climb (1),
pigeon_wings (2), parcel_stamp (2), postmark_total (2), express_bundle (1), ui tık (3). Ortam: uzak saat tik-takı + mum çıtırtısı
(4 kHz üstü enerji ölç), müzik yok ya da çok kısık.

## Aşama B'ye yapılacaklar
0. G0 kör oyuncu bulguları (`qa/EGLENCE-KAPISI.md` sonu): hapın WIN alanı her mektuptan sonra "toplam / bedel" gösterir ve bedeli
   geçince renk değiştirir; WIN/BEST okunur boy; 5 mektupta yaylar, rüzgâr/avize sapması ve damgalar ayrışsın (tekrar hissi);
   kesik yol uçuşla örtüşsün, sapma yolun üstünde görünsün.
1. Sahne: `game/proto.html` yerleşimi aynen (bar hapı 640×58 alt orta, üstünde 40 px boş). K2 karesi `art/k2/` stil hedefi; duvar,
   gözler, değer etiketleri (kodla boyanmış rakam), Quill, uçaklar, vantilatör, avize, tepsi, tomar, sepet ayrı sayfalardan.
2. Hareket (§9): kamera uçağı takip eder (hafif yaklaşma), yaklaşmada duvara zoom ≥0,6 sn; damga anında ekran sarsıntısı; boşta
   vantilatör döner, avize sallanır, mum alevleri, ay ışığında toz, pencereden geçen güvercin gölgesi (5–12 sn), Quill nefes/gözlük.
   Boşta ekranın ≥ %85'i 4 sn içinde kıpırdar.
3. Bar: kit AW Burst hapı (BURST-BAR-SPEC §5 AW sütunu), fiil FLY, seçici 1/3/5 "LETTERS", vurgu rengi kırmızı mühür `#b3262b`.
4. Kurallar sayfası: duvar tablosu, üç katlamanın sınıf olasılıkları, Express Post, Air Mail, oturum kaydı "does not affect results".
5. Ses (yukarıdaki liste), kural 19 ölçümü.
6. Kapak: `art/k2/kapak-taslak-3x4.png` yönünde fg-3x4 / fg-16x9 ayrı, şeffaf.
