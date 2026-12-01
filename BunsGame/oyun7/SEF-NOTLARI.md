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

## 29 Kasım 2026 — v1.3.0 hareket düzeltmesi (BG7 ajanı; sahibe soru yok)
- karar: ajan (arka plan): küçük titreşim yerine kumarhane projektörleri (4 huzme, 9–15 sn'lik yavaş tarama) + 5–9 sn'de bir
  sahneden geçen büyük yuvarlanan çalı / üçlü yarasa / kayan yıldız + daha geniş paralaks. Gerekçe: temaya ait (çöl kenarında
  kumarhane şehri), gözle hemen okunur, tahtayla yarışmaz (huzmeler panonun solundaki ve sağındaki gökyüzünde, bulutların arkasında).
  Arka planı katmanlara kesmek gerekmedi; yeni görsel üretilmedi (0 $).
- karar: ajan (ses): `amb_desert` ortam döngüsü kapatıldı (enerjinin %99,7'si 4 kHz üstünde: Vampire Teller'deki "sürekli tıslama"
  riski). Dosya pakette duruyor (kit manifestine elle dokunulmadı), hiçbir kod çalmıyor; `ses-adlar` bunu "pakette ama istenmiyor"
  diye listeler (uyarı değil).
- karar: ajan (semboller): her sembolün mevcut hikâyesi korunup güçlendirildi (renkli arka ışık, J/Q/K zıplaması, WILD iniş halkası);
  bütün sembolü döndürme/sarkaç yasağı ve 6° denetim sınırı korundu (K tekmesi 5,2° → 4,7°).
- karar: ajan (böcek): kukla yapısı aynı (montaj aynı), yalnız klipler: boşta döngüsü büyüdü, yeni ek oyun `f_bak`, küçük kazançta zıplama.
  Boyut 104 px aynı (büyütmek kutlamada antenleri ekrandan çıkarıyordu, v1.1 kararı).

## 30 Kasım 2026 — v1.3.1: kit ui-core 0.2.6 + sosyal tarama (BG7 ajanı; sahibe soru yok)
- Sosyal metin taraması (kitin en yeni yasak listesi: Stake listesi + cost/costs + çekimler) oyun nesnesinde 66, ekranlarda 600+ metinde **0 bulgu**:
  Roll Model metinleri baştan yasak kelimesiz yazılmıştı ("Texts avoid the stake.us restricted words"), `…Social` ikizi gerekmedi. Resimlerde yalnız
  BONUS / WILD yazısı (kontrol sayfasına bakıldı), tuvalde yalnız rakam.
- karar: ajan (sürüm): yalnız kit + test aracı değişti → 1.3.1 (v1.2.1 kit 0.2.5'te de böyleydi). Mystery ve animasyona dokunulmadı.

## 1 Aralık 2026: sosyal mod kazanç tablosu denetimi
Underdog Issue ("The win table is missing in Social Mode") üzerine yayındaki/son paket sahte RGS'te USD ve XGC+social ile karşılaştırıldı: Game Info'nun 6 bölümü ve Symbol Wins tablosu (sembol, resim, satır, tutar) iki modda aynı, TAMAM; paket değişmedi. `tools/checks.js` `social` grubuna kalıcı karşılaştırma denetimi eklendi (geçti). Kanıt: orkestra/kanit30/sosyal-tablo-*.jpg. karar: ajan (oyun kodu bozuk değil, sürüm yükseltilmedi).
