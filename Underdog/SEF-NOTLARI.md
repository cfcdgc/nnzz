# Şef notları — Underdog (AW17)
**K2: KABUL (25 Kasım 2026, şef).** Fikir tek bakışta okunuyor, üç kişilik ayrışıyor, semboller net ve ayrı renkte.
Üretimde düzeltilecekler (bağlayıcı):
1. Oyun düzeni kodla: 5×4, **kare** hücre ~112 px, sembol doluluğu ≥ %84; tahta + köpek bloğu ≥ %82 Y, üst kenar ekranın tepesine yakın.
2. Arka plan K2'de fazla doygun kızıl ve tahtayla yarışıyor: daha serin (mor-kızıl), puslu, az ayrıntılı, tahtadan parlak; sol alttaki
   kemik dolu kap sadeleşsin. Tek ton payı ≤ %40.
3. Köpek Uppercut'ın pürüzsüz "oyuncak" hacmine yaklaşsın: kürk/kırışık ayrıntısı az, biçimler dolgun. Başlar kesme parça: kafatası,
   alt çene + dil, kulaklar, kaşlar/göz kapakları, göz bebekleri; tasma künyeleri **boş disk** (rakam kodla, kitin boyanmış rakamıyla).
4. Çarpan kuralı: matematik TOPLAM ve ÇARPIM'ı ölçsün; öneri yönetmeninki (taban oyun/normal/süper toplam, gizli bonusta çarpım).
5. Animasyon bu oyunun kaderi: K3 dilimi (kemik kapma + bir yol kazancı + bir baş tepkisi) gerçek sanatla önce kurulur.

**v0.4.0 (29 Kasım 2026, AW17 ajanı, brif `orkestra/ORTAK-29kasim.md`) kararları:**
- karar: ajan (büyük sallanan nesne = mevcut boyalı Yemek Zili; duvar ayağı kodla kesildi, yeni görsel üretilmedi: zil oyunun Dinner Bell bonusunun simgesi, tavandan sarkınca mağaraya ait duruyor).
- karar: ajan (zil yalnız yatayda: dikeyde logo ekranın üstünü kaplıyor, zil logoya binerdi; dikeyde huzmeler, zincir ve olaylar var).
- karar: ajan (ara olaylar ruh alayı / lav fışkırması / rüzgâr: mağara temasına ait, mevcut boyalı sanatla (wisp, column, ember); kitin kodla çizilmiş yarasa silüeti jenerik durduğu için kullanılmadı).
- karar: ajan (lav fışkırmasına ses konmadı: ortam olayının her 6–11 sn'de bir ses çalması tekrar eden ses riski).
- karar: ajan (`amb_cave` döngüsü kaldı: ölçümde saf alçak uğultu (71 Hz, düzlük 0,002, 4 kHz üstü 0); tıslama değil).
- karar: ajan (`J` ve miğferde öne çıkma katmanı yok: büyük zıplamalarıyla toplandığında tek karede sıçrama denetim sınırını (%18) aşıyordu).

**v0.6.0 (1 Aralık 2026, AW17 ajanı; Engine Support iki Issue: aynı adlı oyun yayında, sosyal modda ödeme tablosu yok) kararları:**
- Ad **Hellfetch** (şef kararı). Kod klasörü `Underdog`, Studio slug'ı `underdog`, motor globali `UnderdogEngine`, ses paketi anahtarı `underdog`
  ve matematik dosyaları aynı (oyuncu görmez; matematiğe dokunulmadı).
- karar: ajan (logo metni iki satır **HELL / FETCH**: eski logonun iki satırlık düzeni ve oranı korunur, dikeyde de okunur).
- karar: ajan (espri: son H'nin köşesinde dişli ısırık + levhanın altında sarkan boş künye; künye oyunun çarpan mekaniği, ısırık kemik kapan köpek).
  İlk üretimde künye C'nin yerine sarkıp C'yi küçük harf gibi gösterdi (`art/gen/raw/logo_hf1.png`, kullanılmadı); istem düzeltilip ikinci
  üretim (`logo_hf2.png`) alındı, harfler doğru.
- karar: ajan (kit ui-core'a başka oturum (AsteraBurst) 1 Aralık sabahı commit'siz değişiklik yapıyor, KIT-*-HAZIR bayrağı yok: oyuna
  kurulmadı. `checks.js kurulum` kit kopyasını çalışma ağacı **ya da** git HEAD (yayınlanmış 0.2.6) ile karşılaştırır, satır sonları yok sayılır).
- Studio editöründeki başlık (kapak/kutucuk) ve oyun adı şefin işi: Studio'da "Hellfetch" yazılmalı; `store/` görsellerinde yazı yok.
