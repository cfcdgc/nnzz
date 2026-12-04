# AB39 Teeter Snacks: şef notları (Aşama A, 4 Aralık 2026 gecesi)

Klasör `asteraworks/AsteraBurst/TeeterSnacks` (yeni). Port aralığı 8940–8949: Aşama A'da sunucu açılmadı (prototip `file://` ile
başsız tarayıcıda oynatıldı). Sahibe soru yok; kararların hepsi "karar: ajan".

## Kararlar
1. **Konsept K1'deki ★ Teeter Snacks kaldı**: G0 eğlence kapısı geçti (`qa/EGLENCE-KAPISI.md`), yedeklere (Peony Fuse, Crackle Geodes)
   geçilmedi. Ad denetimi (`orkestra/stake-adlar-2aralik.txt`, `grep -i`): "teeter" 0; "snack" geçen 10 ad var (Sumo Snacks, Midnight
   Snack, Snack Attack...), birleşim yok. karar: ajan.
2. **Raf başına 5 farklı etiket** (K1'de raf başına tek etiket ×1,2/×2/×5/×25 vardı; o tablo RTP'yi tutturmuyordu, ör. GOLD ROW %14 × 25
   = %350). Para spiral seçer (kod ekranı "C4"), 3/5 para farklı spiraller, 5 para = bütün raf. Değer baştan basılı, gerilim yalnız
   "düşer mi". karar: ajan (K1 tablosu taslaktı; etiket çeşitliliği tur içi okunurluğu ve "kıl payı"nı artırıyor).
3. **Varsayılan / taban mod `soda1`** (SODA, 1 para): taban kuralları (isabet ≥ %35, bedeli geçen ≥ %18, std 8–20) bu modda tutuyor;
   CHIPS çok sık öder ama std düşük, CANDY/GOLD ROW isabeti düşük (seçimle gelen karakter). karar: ajan.
4. **RTP %96,40 her modda** (AsteraBurst bandı %96,20–96,50). Maks. **5.000×** (Burst ortancası), yalnız doğal turla: NIGHT SHIFT
   kutusunun ×5.000 sonucu. karar: ajan.
5. **NIGHT SHIFT** (doğal en üst olay, satılmaz, **görünür hedef**): her tekmede çatıdaki kutu sallanır (okunur yaklaşma + kıl payı),
   paket başına 1/50.000 düşer. Ödeme sabit üç kademe (×1.000 %60, ×2.000 %30, ×5.000 %10). Ad notu: "Night Shift" bizim terk edilen
   Vampire Teller'ın (Buns, yayınlanmadı) bir alım modunun adıydı; canlıda değil, varlık değil, yalnız sahne yazısı. karar: ajan.
6. **Tek özel tur SHAKE THE MACHINE 60×** (K1'deki fiyat; BURST-YENI-YOL §8 bandı 25–150×): farklı eylem (bütün raf aynı anda),
   "N can/N tur" paketi değil, tek tur, her zaman kazanır. Ante yok. karar: ajan.
7. **Maskot yok**: otomatın LED ekranı yüz ifadeleri (kodla), ekran dışından tek sert sprite spor ayakkabı (kural 18 riski yok).
   **Kapak karakteri = ayakkabının sahibi, gece vardiyası tezgâhtarı** (kapak-tiklanma §4: kapakta yarı gerçekçi insan serbest; oyunda
   aynı kişi yalnız ayakkabısı/bacağıyla görünür, Aşama B isterse tekmede dizden aşağısını gösterir). Sevimli maskot kapağı alt %27'de
   kaldığı için kanca "tavırlı yetişkin karakter + takılan altın paket". karar: ajan.
8. **AsteraBurst görsel dili** (AW'den ayrı): oyuncak gibi tombul stilize boyama, kalın koyu kahverengi kontur, parlak emaye/krom/folyo
   malzeme, doygun atıştırmalık renkleri, gece sahnesi tek sıcak tepe ışığı + serin dolgu; AW'nin karanlık-epik dili ve yıldız mührü
   yok. Kapak (muaf) yarı gerçekçi. karar: ajan.
9. **Tur uzunluğu:** 1 para ortanca ~2,6 sn; 3 para ~3,5 sn; 5 para ~4,5 sn (paralar 0,45 sn arayla; BURST-YENI-YOL §6 "0,5–0,7 sn"
   yerine 0,45: 5 para ≤ 5 sn kuralı için). Turbo ×0,45 ve 0,2 sn ara. karar: ajan.
10. **Kör oyuncunun "tepsi dolunca ödül" önerisi yapılmadı**: turlar arası metre yasak (BURST-YENI-YOL §7). Tepsi yalnız görsel kayıt.
11. **K2 stil karesi kabul: `art/k2/K2-stil-karesi.jpg` (= `k2_v2.jpg`, istem `k2_v2.txt`, yerleşim referansı `yerlesim.png`).**
    v1 reddedildi: yakınlaşmalı yerleşimden üretildiği için makine ~%89 Y'ye indi (bar nefes payı yok), çatı kutusu küçüktü.
    v2: otomat ortada büyük, 4 raf renkleriyle okunur, SODA rafında kenarda asılı kutu, soldan giren spor ayakkabı, çatıda boş
    (yazısı kodla) mor NIGHT SHIFT kutusu, solda 4 raf kartı, sağda tekme+otomat çizimli el ilanı ve boş nasıl-öder panosu, gece
    benzin istasyonu kanopisi, ıslak asfalt; ekranda yazı yok. Makinenin alt kenarı ~606–618 px (hapın üstü 648): nefes payı
    30–42 px, sınırda; Aşama B'de yerleşim prototip sabitlerinden (MBOT=606) kurulur, sanat oraya oturtulur. karar: ajan.

## Harcama
Görsel defteri `art/gen/spend.jsonl` (Aşama A tavanı 0,50 $): kapak_v1 0,0506 + k2_v1 0,0456 + k2_v2 0,0457 = **0,142 $**
(`gpt-image-2.6-sunburst`, gen.mjs). Ses yok.

## Doğrulanmayanlar
- G0'da kör oyuncu Sonnet ajanıydı (insan değil); 62 tur oynadı. Kapak ızgarasının kör tıklama testi sahibin/şefin işi (anahtar açılmadı).
- Olasılıklar ve tekme/dump/bilet dağılımı RTP'ye göre seçildi; "ne kadar sık tekme görmek eğlenceli" ölçülmedi (kör oyuncu 56 turda 6 tekme gördü).

## Aşama B (4 Aralık 2026)
12. **Yerleşim prototip ölçülerinden kuruldu.**
    - Dolabın alt kenarı serbest alanın alt kenarına oturur. Kitin hap barı serbest alanın 40 px altından başlar, yani boşluk tam 40 px olur (`checks.js acilis/boyut` ölçer).
    - Dikeyde düzen 720×1100. Pompa yok, kartlar tek sırada. karar: ajan.
13. **Dikeyde tekme dolabın ön alt-sol köşesine geliyor**, yatayda dolabın sol yanına. Kız dikeyde dolabın önünde durduğu için böyle bırakıldı. karar: ajan.
14. **Sallanma ve düşüş biçimleri dürüst.** Sallanma 4 biçim (sway/jitter/slide/pause), düşüş 4 biçim (tumble/flip/bounce/slide). İkisi de tur kimliği, jeton ve sarmal numarasından hesaplanır; sonuca bağlı değildir. Kitabın sonucu yalnızca "asılı kalır / düşer" kararını verir. karar: ajan.
15. **Ses.** İlk denemede hesapta 493 kredi vardı (yedek 500): üretim durdu, geçici olarak ödünç paket kuruldu.
    - Şef yeni anahtarı verdi (ORTAK-4aralik kural 30, tavan 2.700). Ödünç paket ve aracı silindi.
    - Bu oyunun 27 olayı ve müziği üretildi. Defterde 2.292 kredi.
    - Kitin master kapısı yaklaşık 125 çekimi reddetti; çoğu `burst` markasının parlaklık bandının dışındaydı, kalanı fazla sivri ya da kısıktı.
    - Üç tur yeniden istem yazıldı. Kalan eksik çekimler oyunun kendi kabul edilmiş çekimlerinden ±2–5 yarım ton perde ve tempo kaydırılarak türetildi (`ses/kaynak/turetilen.json`, 25 dosya).
    - `ses-denetim` sonucu: kırmızı 0. `ui_select_shelf` ve `ui_tap` istemden çıkarıldı; yerlerine kitin `ui_select` ve `ui_click` sesleri kullanılıyor. karar: ajan.
16. **Shake The Machine açıklaması düzeltildi.** "Always wins" yazıyordu; en düşük sonuç 60× bedele karşı 0,6× olduğu için yanıltıcıydı. Yeni metin: "at least one always drops". karar: ajan.
17. **Kız ekranın altındaydı (düzeltildi).** Kukla görünümünün merkezi kutunun ortası; kız `L.H` noktasına konunca ayakları
    720 px ekranda ~843 px'e, barın altına düşüyordu. Artık ayaklar yerleşimin tabanında (`kiz.view.y = L.H - L.kiz.h / 2`).
    Tam boy bakış `qa/kanit/maskot.jpg`: dinlenme, izleme, yüz buruşturma, tekmenin temas karesi, sevinç, omuz; uzuvlar bağlı,
    ayak dolaba değiyor. Eklem denetimi: kırmızı 0, sarı 1 (tekme 0,46 sn'de gövde-sağ bacak yakınlığı, gözle sorun yok).
18. **Sayı kitap sırasıyla gider.** Paralar yan yana oynadığı için sonraki toplam bazen önce hazır oluyor, sayı 4,2 → 9 → 3,2 → 9
    gibi geri gidiyordu (checks chips5). Her toplam artık kitaptaki bir önceki toplam gösterilmeden açılmıyor (`sirala` kapıları,
    `siraBitir`). karar: ajan.
19. **Sosyal kurallar:** "Each coin costs…" cümlesinin sosyal ikizi yazıldı ("Each coin is worth one play amount…").
20. **Barla boşluk:** 1280×720'de dolabın alt kenarı ile hapın üstü arası tam 40 px. Kitin nefes bandı pencereyle ölçeklenir
    (800×450'de 36, 1920×1080'de 60, telefonda iki satır, popout'ta 16–20 px); dolap her boyutta bandın üstünde durur, hiçbir
    sahne parçası banda girmez (`checks acilis/boyut`). K2 koşulu 1280×720 referansında ölçüldü. karar: ajan.
21. **Karşılama arka planı** (`game/assets/intro/bg.webp`) şablonun yer tutucusuydu; sahnenin kendi parçalarından (uzak plan,
    kanopi, pompa, lamba, çöp, yağ tenekeleri, dolap) kuruldu, kit 8 px bulanıklaştırıp karartıyor. karar: ajan.
22. **Raflar yeniden kurulurken boş ebeveyn hatası** (slam ve büyük kazançta `removeChild` of null): atıştırmalıklar artık
    `addChild` ile taşınıyor (PIXI eski ebeveynden kendisi çıkarır), yok edilmiş olanlar atlanıyor. karar: ajan.
23. **Hareket:** 4 sn boyunca hiç kıpırdamayan blok %8,7 (sınır %12); 1 sn pencerede ortanca %16,1, en kötü %17,5 (bar dışı %13,8) (`qa/kanit/hareket.txt`).

24. **UI ölçümü gerçek oyunda, hap listesiyle.** Kitin `ui-olcum` aracı hapta bilerek olmayan öğeleri (BUY, FS sayacı, TOTAL× şeridi)
    zorunlu saydığı için 900 kontrolde 250 hata verdi (istek zaten `orkestra/istekler-kit.md` kit-burst-bar madde 7).
    `tools/ui-olcum.js` Foldwing Airmail'in gerçek oyun ölçümünden uyarlandı: ui-core denetimleri + hap kuralları + sahne kutuları
    (dolap, kız, ilan, pano, raf kartları serbest alanda, hiçbiri hapa değmiyor), 13 boyut × 8 durum. karar: ajan.

25. **Kız 10 birim sağa** (yatay `kiz.x` 96 → 106): 1920×1080'de ceketinin omzu ekranın solundan 10 px taşıyordu (UI ölçümü).
    Onay kartındaki amblem ışığının panelden kesilmesi kitin düzeni: `orkestra/istekler-kit.md`'ye yazıldı, ölçümde ayrı not. karar: ajan.

26. **Ses çakışması (ses-cakisma).** İlk ölçümde Shake The Machine 20 paketi aynı anda düşürdüğü için `stuck_sigh` 100 ms'de 5 kez,
    `drop_thunk` aynı anda 5 kopya, sahnede 18 ses üst üste (eşik 12) çıktı (`qa/tmp-sc/cakisma-once.json`). Sahnenin tek seferlik
    sesleri artık bir sınırlayıcıdan geçiyor: aynı ses 100 ms'de en çok 2, 700 ms'de en çok 3 kez başlar; son 400 ms'de 8 sahne sesi
    başladıysa sık sesler atlanır. Hikâye sesleri (tekme, shake, night shift, bilet, sayım sonu, maks.) hep çalar. karar: ajan.

27. **[31] 3/5 COINS onayı (şef kararı, 4 Aralık).** 1 jetondan 3 ya da 5 jetona ilk geçişte kitin onay kartı ("Turn this feature on?",
    tur başına yeni fiyat, "stays on until you switch it off") açılır; Cancel 1 jetonda bırakır. Onaydan sonra 3↔5 arasında sormaz;
    oyuncu 1 jetona dönünce onay sıfırlanır. Kitin seçicisinde onay yuvası olmadığı için kart oyundan `Kabuk.son.ui.open('confirm')` ile
    açılıyor, onay düğmesi dinlenip seçim yeniden yapılıyor (`game/oyun.js` adetSor). checks `secim` [31] satırları.

## Harcama (Aşama A + B, 4 Aralık 2026 sonu)
- Görsel: `art/gen/spend.jsonl` 18 çağrı, **0,947 $** (tavan 1,85 $).
- Ses: `tools/ses-harcama.jsonl` defter toplamı **2.292 kredi** (oyun tavanı 2.700).
