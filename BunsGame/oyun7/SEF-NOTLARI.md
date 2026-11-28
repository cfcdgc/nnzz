# Şef notları — Roll Model (BG7)
**K2: KABUL (25 Kasım 2026, şef).** 6×5 kabul (yönetmenin gerekçesi doğru: maskot ve top tahtanın üstünde yer istiyor).
Üretimde düzeltilecekler (bağlayıcı):
1. Tahta bir **otoyol reklam panosu** (billboard) olarak okunmalı: ampullü çerçeve, kafes ayaklar; çerçeve temaya ait nesne.
   Oyun düzeni kodla: kare hücre ~87–92 px, doluluk ≥ %84 (K2'de yatay boşluk ~30 px), tahta alt kenarı bar bölgesine taşmaz.
2. Böcek + top büyüsün (yükseklik ≥ %24 Y; top büyüdükçe panonun üstünü doldurur). Top **gerçekten** yapışan sembollerle kaplanır
   (kodla: yapışan sembol sprite'ları topun yüzeyine dizilir), çarpan topun üstünde boyanmış rakamla.
3. Düşük harfler temaya ait malzemeden: neon tüp / kumarhane jetonu kakma (düz blok harf "standart font" gibi okunur).
   Yüksek semboller oyuna özel dokunuş taşısın (böcek/çöl/otoyol: ör. zar yerine kaktüs çiçeği DEĞİL; kumarhane nesneleri kalsın ama
   her birinde altın-neon ortak dil).
4. Stake'te `blockr/dung-deal` var (kaide üstünde mücevherli top, ROLL sembolü, top satırın üstünden yuvarlanır). Bizimki ayrışsın:
   kaide yok, ROLL sembolü yok, top panonun üstünde böceğin sırtıyla itilir ve **semboller topa yapışır**. Ekranına bir kez bak:
   `referans-gorseller/genel-241-oyun/006/idle0.jpg` (yalnızca farklı olmak için).
5. Külçe (Gold Nugget) "düşen çarpan sembolü" ailesine benzemesin: çarpan taşımaz, topu bir boy büyütür; matematik gereksiz bulursa çıkar.

## 27 Kasım 2026 — v1.1 matematik kabul ve metin kararları (karar: şef)
- v1.1 matematiği kabul: taban lookup std 7,162 (şef bağımsız hesapladı), RTP %96,69 her mod, verify "All checks passed.".
- Fast Lane kartı: "about 10 times" (ölçüm 9,94).
- Menü oynaklık puanları: Night Drive 3, High Roller Suite 4 (diğerleri aynı).
- Golden Mile kural metni: gizli en üst bonusun gücü öne çıksın: "The hidden top ride: 3 spins, the ball starts at ×2 and grows
  a size on every winning step — the only road where a single run can reach 5,000×." (doğru olduğunu motordan doğrula; değilse sayıyı düzelt).
- `TASARIM.md`/`NOTLAR.md` v1.1 sayılarına güncellenir (sanat/anim ajanı).
