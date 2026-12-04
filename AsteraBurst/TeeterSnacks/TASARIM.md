# AB39 Teeter Snacks: tasarım (Aşama A, 4 Aralık 2026 gecesi)

Bağlayıcı yol: `studio-kit/arastirma/BURST-YENI-YOL-2026-12-04.md`. Bar: `orkestra/k1-4aralik/BURST-BAR-SPEC.md` (AsteraBurst hapı).
Kurallar tek kaynakta: `engine.js` (başlık yorumu = kural metni). Olay sözleşmesi: `math/OLAYLAR.md`. Kararlar: `SEF-NOTLARI.md`.

## Fikir (B0)
**Tek cümle:** Gece yarısı ıssız bir benzin istasyonundaki eski otomata bozuk para atarsın; spiral döner, paket kenara gelir,
sallanır, ve ya düşer ya da camın arkasında asılı kalır.
- **Oyuncu ne seçer:** (1) **raf** (sahnede, dokunarak; 4 raf = 4 eşit bedelli mod), (2) **para sayısı** 1/3/5 (hapın seçicisi; bedel = adet).
- **Sonuç nereden okunur:** paketin fiyat etiketi rafın ön dudağında baştan basılı; gerilim yalnız "düşecek mi" sorusunda, paket
  kenarda sallanırken. Doğal en üst olay gizli değil: otomatın tepesindeki ışıklı **NIGHT SHIFT** kutusu her tekmede sallanır.
- **Doymuş alan değil:** kutu/kapsül açma yok (sonuç gizli değil, etiketli). En yakın rakip Rolly (makineden nesne çıkar); fark:
  değer baştan görünür, oyuncu rafı seçer, gerilim düşme/takılma (görünür kıl payı). Canlıdaki iki otomat oyunu (Scumbag Vending,
  YŌKAI VENDING) slot düzeninde, spiral + takılan paket ritüelini kullanmıyor (K1 notu).

## Raflar (mod = raf × para sayısı; hepsi aynı RTP)
| Raf | Kod | Etiketler (5 spiral, ×bahis) | Takılma | Kart üstündeki yazı |
|---|---|---|---|---|
| GOLD ROW (üst) | A | ×5 ×8 ×10 ×20 ×50 | neredeyse her zaman | STICKS ALMOST ALWAYS |
| CANDY | B | ×1 ×2 ×3 ×5 ×10 | çoğunlukla | STICKS MOSTLY |
| SODA (varsayılan) | C | ×0,5 ×1 ×1,5 ×2 ×5 | sık | STICKS OFTEN |
| CHIPS (alt) | D | ×0,2 ×0,5 ×0,8 ×1 ×2 | seyrek | STICKS RARELY |
Her para rafın bir spiralini tuşlar (3 ve 5 parada farklı spiraller; 5 para = bütün raf). Paket başına sonuç: **STUCK** (0) ·
**DROP** (etiket) · **KICK** (takılır, ekran dışından spor ayakkabı tekmesi, paket + arkasındaki düşer: 2 × etiket) · **DUMP**
(spiral boşalır: 3–6 × etiket) · **GOLDEN TICKET** (paketten altın bilet: etiket ×10/×20/×50). Her tekme NIGHT SHIFT kutusunu
sallar; nadiren düşer: otomat boşalır, ×1.000/×2.000/×5.000 (turda en çok bir kez). Maks. 5.000× (doğal tur).
**Özel tur (tek, alım): SHAKE THE MACHINE 60×**: başka bir eylem: ayakkabı otomatı üç kez tekmeler, 20 ön paketin hepsi aynı anda
sallanır, düşenler raf raf iner, bir spiral her zaman boşalır, NIGHT SHIFT kutusu da düşebilir. Her Shake kazanır. Sahnede duvara
bantlı sarı el ilanı; dokununca onay kartı (kitin onay akışı). Ante yok, Mystery yok, bedava tur yok, gizli bonus yok.

## Tur senaryosu, saniye saniye (1 para, SODA, normal hız; prototipin zaman çizelgesi `game/proto.html` `timeline()`)
| Zaman (sn) | Aşama | Görüntü | Ses (Aşama B) | Sayı |
|---|---|---|---|---|
| 0,00 | Basış | VEND çöker (80 ms); para panelin yuvasına düşer; kırmızı kod ekranı rafın kodunu yakar ("C4") | jeton tıngırtısı + tuş bipi | bakiye bahis kadar düşer |
| 0,28–1,13 | Kalkış / yaklaşma | tuşlanan spiral döner, paket öne kayar ve büyür; kamera o spirale yaklaşır (×1,16); diğer raflar loş | motor vınlaması (yükselen) | rafta o paketin etiketi parlak |
| 1,13–(1,48…2,03) | **Okunur pencere: sallanma** (0,35–1,05 sn, değişken) | paket dudağın üstünden sarkar, öne eğilir (26–50°), sağa sola sallanır; LED yüz gözlerini paketten ayırmaz | motor durur; plastik gıcırtı, kalp atışı gibi tık | — |
| karar anı | Düşer | paket döne döne tepsiye iner (0,32 sn), tepside büyür (×1,7, geri oturur), etiket damgası tepsinin üstünde ("×1,5"); LED yüz sevinir | tok "thunk" + damga | kazanç kesinleşir |
| karar anı | Takılır | paket en büyük eğimden geri yaylanıp 22°'de asılı kalır (kıl payı görünür); LED yüz üzülür | gıcırtı + sessizlik | 0 |
| +0,6 (takılmadan sonra, nadir) | Tekme | ekran dışından beyaz spor ayakkabı makinenin yanına çarpar, kamera sarsılır, cam titrer, NIGHT SHIFT kutusu sallanır, iki paket düşer: "2 × ×1,5" | tekme vuruşu, cam sarsıntısı, kutu tıkırtısı | 2 × etiket |
| nadir | Dump | ilk paket düşer, spiral durmaz, 3–6 paket arka arkaya akar: "4 × ×1,5" | art arda thunk'lar (perde merdiveni) | n × etiket |
| nadir | Altın bilet | düşen paketten altın bilet fırlar, "GOLDEN TICKET ×20" | parlak çan | etiket × bilet |
| çok nadir | NIGHT SHIFT | tekmeden sonra tepedeki kutu kenara kayar, düşer; ışıklar titrer, bütün spiraller boşalır, tepside dağ; dev "NIGHT SHIFT ×2000" | alarm + yağmur gibi paket sesi | ×1.000–×5.000 |
| bitiş | Kayıt | düşen paketler tepside oturum boyu birikir (yalnız görsel); WIN hapın üstünde sayar, BEST güncellenir | | toplam |
Ölçülen (prototip zaman çizelgesi, doğal turlar; `qa/proto/sure.json`): ortanca 1 para SODA ~2,6 sn, turbo ~1,2 sn; 3 para ~3,5 sn,
5 para ~4,5 sn (paralar 0,45 sn arayla; turbo 0,2 sn); en uzun doğal tur (NIGHT SHIFT) ~7 sn; Shake ~4,6 sn.

## Seçici ve bar (Aşama B, BURST-BAR-SPEC §2, §5 AsteraBurst)
- Raf seçimi **sahnede**: rafın camına ya da soldaki renkli karta dokunmak. Seçili raf parlak, öbürleri loş; seçili rafın
  etiketleri büyük ve konturlu basılır; sağdaki "nasıl öder" kartı rafın adını, takılma sıklığını ve etiket aralığını gösterir.
- Hap (640×58, alt orta, 14 px alt boşluk): [≡ ⟳ ⚡] [1|3|5 COINS · Total $3.00] [− $1.00 +] [ VEND 200×46 ]. Bakiye solda, WIN ve
  BEST sağda hapın üstünde küçük yazı. Ses ikonu sağ üst köşe. Tur sırasında VEND → SKIP (hızlandırır, sonucu değiştirmez),
  otomatikte STOP. Boşluk = VEND. Hap zemini otomatın krom paneli + çizik (oyunun boyalı 3 parçası: `hap.webp`, `fiil.webp`, `fiil-bas.webp`).
- Özel tur hapta değil: duvardaki el ilanı "SHAKE 60×".

## Ses olayları listesi (Aşama B; kural 19: eşzamanlı çalma sınırı + en kısa aralık; sık olaylara 3–5 çekim)
`coin_in` (jeton, 3 çekim) · `key_beep` (tuş, 4) · `motor_spin` (spiral motoru, döngü değil kısa çekim, 3) · `teeter_creak` (plastik
gıcırtı, 4, sallanma süresine göre kesilir) · `drop_thunk` (tepsiye düşüş, 5, dump'ta perde merdiveni) · `stuck_sigh` (takılma,
LED yüzün iç çekişi, 3) · `kick_hit` (tekme, 3) · `glass_rattle` (cam, 3) · `box_wobble` (çatı kutusu tıkırtısı, 3) · `stamp` (etiket
damgası, 4) · `ticket_chime` (altın bilet, 2) · `night_alarm` + `snack_rain` (NIGHT SHIFT) · `shake_rumble` (Shake) · `ui_tap`,
`ui_select_shelf` (raf seçimi, 4) · ortam: floresan uğultusu yok (Vampire "constant hissing" dersi), yerine seyrek uzak araba geçişi,
güve kanat tıkı. Müzik: düşük tempolu gece lo-fi döngüsü (kural 19 askıya alma dersi).

## Aşama B'ye yapılacaklar
1. Sahne PixiJS'e (kit 0.4.x + AsteraBurst hapı); yerleşim prototipten (`game/proto.html` sabitleri), sanat K2 karesinden.
2. Sanat sayfaları: otomat gövdesi + cam + 4 raf paket türü (her türün 5 etiket varyantı değil: etiket kodla basılır), spiral (kodla),
   tepsi, kontrol sütunu, NIGHT SHIFT kutusu (yazı kodla), spor ayakkabı (tek sert sprite, kural 18 riski yok), el ilanı, raf kartları,
   arka plan (kanopi, ıslak asfalt, pompa) + kapak katmanları (`fg-3x4.png`, `fg-16x9.png`, ayrı).
3. Kör oyuncunun bulguları (`qa/EGLENCE-KAPISI.md`): (a) SHAKE el ilanı ve STICKS noktaları yazısız anlaşılmıyor → el ilanına tekme
   piktogramı + titreyen otomat ikonu, STICKS yerine raf kartında takılı kalmış paket piktogramı (1–4 paket); (b) iki-üç turdan sonra
   hareket tekrar ediyor → sallanmanın 3–4 ayrı karakteri (yavaş salınım, titrek, yana kayma, "bir an durup" düşme), tekme öncesi
   ayakkabının ekranda bir an görünmesi, LED yüzün daha çok ifadesi; dump'ta paketlerin sekmesi; (c) "tepsi dolunca ödül" isteği
   **yapılmaz** (turlar arası metre yasak, BURST-YENI-YOL §7); tepsi yalnız görsel kayıt kalır.
4. Boşta ekranın ≥ %85'i 4 sn içinde kıpırdar: kanopi tüpleri, güveler, asfalttaki yansıma, cam yansıması, LED yüz, raf paketlerinin
   hafif titreşimi (kompresör), uzak araba farı geçişi (5–12 sn).
5. Kural 19 ses çakışması: 5 parada üst üste binen motor/thunk sesleri için eşzamanlı sınır; Shake ve NIGHT SHIFT'te ses kaydı ölçümü.
6. Kurallar sayfası: raf tablosu, olay tablosu, "aynı RTP her rafta", "tepsi yalnız görsel kayıt, sonucu etkilemez", maks. 5.000×.
7. Sosyal mod: VEND/COINS/SHAKE değişmez; BET → PLAY AMOUNT; alım kartı "PLAY 60×".
