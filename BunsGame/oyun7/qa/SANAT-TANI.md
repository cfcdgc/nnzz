# Roll Model v1.0.0 — neden "Low quality assets" okundu (27 Kasım 2026, sanat ajanı)

Kaynak: `orkestra/kanit/BG7-oyun-bosta.jpg`, `BG7-oyun-kazanc.jpg`, `game/assets/semboller.webp` (tek kontrol sayfasında,
Eye Owe You boşta karesiyle yan yana). Ölçüler `orkestra/kanit/BG7-ozet.md` K6 tablosundan.

## Semboller (ana neden)
- Yüksekler jenerik kumarhane klipartı: **zar, martini, banknot rulosu, elmas**. Hiçbiri oyunun fikrine (bok böceği, çöl otoyolu,
  "yüksek hayat" mizahı) ait değil; başka herhangi bir slotta da durabilirler. Sahibin "net semboller" (Paperclip/Uppercut) ölçütünde
  "tek, hemen tanınan, **temaya ait** nesne/karakter" şartını tutmuyorlar.
- Zar beyaz-fildişi: koyu tahtada en parlak leke, 5×6'da kalabalık ve "boş" okunuyor; rulo ile kokteylin yeşil sapı aynı tonda.
- Düşük harfler düz, ince altın kenarlı "font" gibi; hacim yok (yan yüz, kalınlık), tema malzemesi yok. Hücrenin ~%84'ü ama et ince:
  kaplama düşük, 60 px'te harfler ince çizgiye dönüyor.
- Hücre 77 px (ekranda): sembol küçük; düşük harf tekrarları (K K K, 10 10) tahtanın çoğunu kaplayınca ekran "harf ızgarası" okunuyor.

## Maskot
- Böcek iyi çizilmiş ama ekranda ~100 px; tahtanın üstünde tek başına küçük bir figür, yüz ifadesi seçilmiyor. Top ×1'de 60 px'ten
  küçük görünüyor (×1 iken ~54 px). Kirişteki konumunda gökyüzüyle (teal kabuk / teal bulut) ayrışması zayıf.

## Arka plan
- Gök, bulut, ay, şehir, mesa, otoyol, kaktüs: tamamı doygun ve keskin; tahtadan daha renkli ve daha ayrıntılı. 3★ deseninin tersi
  (arka plan tahtadan parlak ama **soluk ve sade** olmalı). Sol alttaki iri kaktüs tahtayla yarışıyor.

## Çerçeve
- Pano çerçevesi ince (direkler ~%2,8 G), tahtayla birlikte **%61 Y**: ekranın üst %25'i "boş gökyüzü + küçük böcek". Tahta,
  sahnenin içinde küçük bir tabela gibi duruyor; referanslarda tahta ekranın merkezi nesnesi (%77–86 Y).
- Kirişin üstündeki yol (oyunun fikri) çerçeveden kopuk: böcek ve top "tahtanın üstünde duran ayrı süs" gibi.

## Kapak / kutucuk
- Eski yüksek semboller (zar, kokteyl, banknot) ve eski düzen; yeni sanatla uyumsuz kalacak, yeniden dizilmeli.

## Ne yapılacak (bu turda)
1. Yeni yüksekler (oyunun kendi istemi): **Yakut Skarabe** (kırmızı-altın böcek muskası, H1), **Pembe Cadillac** (H2),
   **Kovboy Kaktüs** (şapka ayrı parça, H3), **Turuncu benzin pompası** (H4). Düşükler: yol tabelası gibi kalın, yan yüzlü (hacimli),
   perçinli emaye harfler, her biri ayrı doygun renk (10 turkuaz, J limon, Q mor, K mavi, A sarı). WILD/BONUS/külçe rozetleri korunur
   (yazılı rozet şartını zaten tutuyorlar; bütçe yeni yüksek/düşüklere). karar: ajan.
2. Düzen: pano çerçevesi iki katlı bir **otoyol köprü panosu** olur: üst katta yol (böcek + top + tabela çerçevenin içinde),
   alt katta tahta. Çerçeve dahil ≥ %74 Y, hücre 77 → ~91 px.
3. Arka plan kodla soluklaştırılır (doygunluk/kontrast düşer, parlaklık korunur); iri ön plan kaktüsü küçülür.
4. Kapak ve kutucuk yeni sembollerle yeniden dizilir.
