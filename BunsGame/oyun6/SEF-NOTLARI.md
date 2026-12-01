# Şef notları — Eye Owe You (BG6)
**K2: KABUL (25 Kasım 2026, şef).** Vitrinin üstünden bakan tek gözlü rehinci + lup + fiyat etiketi: fikir net, dil Buns'a uygun.
Üretimde düzeltilecekler (bağlayıcı):
1. Oyun düzeni kodla: 5×4, kare hücre ~114 px, doluluk ≥ %84 (K2'de yatay ~%70). Vitrin + baş bloğu ≥ %84 Y.
2. Arka plan sadeleşsin: düz renk blokları, az eşya (kasa ve yazar kasa kalabilir, raf siluetleri azalsın), tahtadan parlak; alt şerit
   tezgâh önüyle dolu ama koyu olmasın.
3. Harfler temaya gömülsün (kuyumcu kolyesi / rehin etiketi malzemesi; düz "standart" harf değil). 10 (camgöbeği) ile yüzük (buz
   mavisi) ayrışsın. Cam göz sembolü kalabilir; itici durmasın (parlak, karikatür).
4. Maskot kesme parça: baş, göz kapağı, iris/göz bebeği (makaraları izler), kaş, kulaklar, raydaki parmaklar, lup kolu (teleskop
   parçaları), etiket. Üçüncü el, ikinci lup yok; ağız görünmesin. Etiketteki çarpan kodla yazılır (kitin boyanmış rakamı).
5. Matematik: "her spinde ekspertiz" düşük volatilite ile ×250–×500'ün görünmesini dengelesin; Final Offer'da hiç ödemeyen alım %0.

## 30 Kasım 2026 — v0.2.0: Engine Support Issue'ları + 28 Kasım değişiklikleri (BG6 ajanı; sahibe soru yok)
- karar: ajan (Mystery kartsız, BASLA §9.1): Mystery Ticket fişleri artık **yüzü açık** iner (eski "ters iner, sırayla çevrilir" kaldırıldı:
  ters fiş sayıyı gizliyordu, sahip "spinde kaç bonus gelecek heyecanı" istedi). 1.–2. makarada fiş, 2 fiş ekrandayken 3.–5. makara kitin beklenti
  kuralıyla yavaşlar (mevcut `beklentiKurali`), sonra fişler tahtada sütun sırasıyla 1, 2, 3… diye boyalı rakamla sayılır (`bonusSay`, yükselen
  `mystery_flip`, sonda `mystery_reveal`, 5'te sarsıntı), kepenk iner, kitin bonus giriş kartı. `hooks.mystery` çağrılmıyor.
- Matematik **değişmedi**: yayın tablosundaki 113.351 Mystery turunun hepsi motorla oynatıldı; açılış spininde fiş sayısı = `reveal.scatters` =
  `fsTrigger.pos` = sonuç (3/4/5 → 41.616 / 31.735 / 40.000 tur), 1.–2. makarada her turda fiş, makara başına ≤ 1, açılışta tavan 0, bonussuz 0,
  ağırlıklı pay %48,000 / %34,000 / %18,000, RTP %96,6900. Yeniden derleme gerekmedi.
- karar: ajan (sosyal ad): gizli bonusun oyun nesnesindeki kimliği `paid` → `full` (kabuğa giden ad; kit 0.2.6 sosyal modda mod kimliklerini de
  tarar ve "paid" yasak). Motorun olay türü `paid` ve matematik mod adları (`base, ante, offer, iou, tag, mystery`) aynen; sahne kabuğa
  `KABUK_TUR` ile `full` der. Sosyal adı "Settled in Full", "Cash Roll" sembolünün sosyal adı "Coin Roll".
- karar: ajan (sosyal metin): körlemesine kelime değiştirme (`sos()` regex) kaldırıldı; her metnin sosyal ikizi elle yazıldı (`ikiz`,
  `kurallar(social)`); "Costs 200× the bet" → "Can be played for 200× the play amount".

## 1 Aralık 2026: sosyal mod kazanç tablosu denetimi
Underdog Issue ("The win table is missing in Social Mode") üzerine yayındaki/son paket sahte RGS'te USD ve XGC+social ile karşılaştırıldı: Game Info'nun 6 bölümü ve Symbol Wins tablosu (sembol, resim, satır, tutar) iki modda aynı, TAMAM; paket değişmedi. `tools/checks.js` `social` grubuna kalıcı karşılaştırma denetimi eklendi (geçti). Kanıt: orkestra/kanit30/sosyal-tablo-*.jpg. karar: ajan (oyun kodu bozuk değil, sürüm yükseltilmedi).
