# Şef notları — Bonelegs (AW18)
**K2: KABUL (25 Kasım 2026, şef).** "Tahta = tavuk bacaklı kulübe" fikri güçlü ve özgün; ad Bonelegs.
Üretimde düzeltilecekler (bağlayıcı):
1. Oyun düzeni kodla: 5×5, kare hücre ~100 px, doluluk ≥ %84 (K2'de yatay ~%75); çatı kalınlığı ~%10–12 Y, kulübe + bacaklar ≥ %84 Y.
2. Fener sayısı: **6** (3 + 3), tek kurukafa-fener parça takımı altı kez kullanılır (kafatası, çene, alev kareleri/alev parçaları, kazık).
   Çarpan değeri fenerin üstünde/alevinde yazılı (kitin boyanmış rakamı); mekanik her an okunur.
3. Yüksek semboller koyu zeminde kaybolmasın: kara kedi ve kazan kenar ışığıyla açılsın, altın/mücevher zenginliği artsın.
   A (kehribar) ile WILD (kor) ve K (limon) ile BONUS (yeşil) tonları ayrışsın.
4. Kulübe kesme parça: çatı, gövde/çerçeve, baca (duman), pencere gözleri, iki bacak (uyluk, incik, pençe; eklemler tüy/pul altında).
   Bonus dönüşü 2B'de kâğıt gibi durmasın: dönüş sırasında toz bulutu + sıçrama + yan yüz ara karesi (tek ek görsel) kullan.
5. Kafatasları ve dokular daha karikatür, daha az ince ayrıntı (yosun, saçak, pul sadeleşsin).

## 30 Kasım 2026 (AW oyun ajanı, v1.1.0)
- karar: ajan — Bonelegs'te tahtanın ortasında taş kazanç levhası yok: tutar kulübenin eşiğinde (tahtanın altında), boyanmış rakamla, levhasız
  yazılıyor. Underdog'da kaldırılan tür (taş plaka) burada olmadığı için 28 Kasım levha isteği bu oyuna uygulanmadı; eşik sayımı kaldı.
- karar: ajan — Mystery spininde kulübe önde kalır (eskiden kart için arkasını dönüyordu); yalnız bonus gerçekten başlarsa döner. Spin başında
  cadı kıkırtısı (sonucu söylemez), boş sonuçta makaralar durduktan sonra homurtu. Mor Mystery tonu kalktı (sonuç ekranda yalnız BONUS sayısıyla).
- karar: ajan — sosyal kurallar metni ayrı yazıldı (`oyun.js` `kurallar().social`), Ante adı sosyalde "Ante Boost" (önceden vardı). Mod kimlikleri
  (`base ante ride turn scorch mystery`) yasak terim içermiyor, matematikte ve oyunda aynı.
## 1 Aralık 2026: sosyal mod kazanç tablosu denetimi
Underdog Issue ("The win table is missing in Social Mode") üzerine yayındaki/son paket sahte RGS'te USD ve XGC+social ile karşılaştırıldı: Game Info'nun 6 bölümü ve Symbol Wins tablosu (sembol, resim, satır, tutar) iki modda aynı, TAMAM; paket değişmedi. `tools/checks.js` `social` grubuna kalıcı karşılaştırma denetimi eklendi (geçti). Kanıt: orkestra/kanit30/sosyal-tablo-*.jpg. karar: ajan (oyun kodu bozuk değil, sürüm yükseltilmedi).
