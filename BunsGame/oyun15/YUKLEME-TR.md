# Alligator Distillery v1.0.1 (BG45, BunsGame oyun 15): yükleme notu

**Front v2 (v1.0.1, 4 Ara):** sahip timsahta kopuk el gördü (önkollar kollukların arkasındaydı, yalnız eller görünüyordu). Önkollar
kollukların önüne alındı; camın içine üçüncü ateş ışığı (durağan blok %12 sınırındaydı → %6,1). Yalnız ön yüz değişti: `game/assets/maskot.json`,
`game/sahne-oyun.js`, `game/oyun.js` (sürüm 1.0.1); araçlarda `tools/anim-gen.js`, `tools/ayar.json`. **Matematik v1 aynı, yeniden yüklenmez.**
Studio'ya yalnız `AlligatorDistillery-v1.0.1-frontend.zip` (Front v2); `release/v1.0.0/frontend`'e göre değişen 3 dosya: `assets/maskot.json`, `oyun.js`, `sahne-oyun.js`.
Önce: **4 Ara onaya gönderildi** (`bunsgame/alligator-distillery`, Math v1 + Front v1; Only on Stake, %7,5 Guaranteed; Studio 311,7 MB
matematiği kabul etti; kapak gradyanı #3a9a52, başlık ALLIGATOR/DISTILLERY genişlik 2).

Paket: `release/v1.0.1/` (`frontend/`, `math/`, `store-art/` ve üçünün zipi; ayrıntı `manifest.json`). Studio'ya yükleme ve incelemeye
gönderme şefin işi. Bu ajan yüklemedi, göndermedi.

## Ne yüklenecek
- **Matematik** (`math/`): `index.json` + 6 mod için `lookUpTable_<mod>_0.csv` ve `books_<mod>.jsonl.zst`. RTP her modda %96,69,
  maks. kazanç 5.000×. `math/verify.js` geçti. Studio oynaklığı (taban tablo std) yerel ölçümde **6,17** (Buns sınırı 7,5 → Low).
  `publish/` 311.677.088 bayt (297,2 MiB; ondalık 311,7 MB). 300 MB sınırı MiB okunursa içinde, ondalık MB okunursa
  üstünde: Studio sınırı reddederse `math/run.js` kitap sayısı (`simsScale`) düşürülüp yeniden derlenmeli (bu ajan derlemedi).
- **Ön yüz** (`frontend/`): `index.html` kökte; tam davranış koşusunda yüklenen dosyalar + adla kurulan resimler.
  Paket dışında kalan 12 dosya (`manifest.json` `unused`): ölçer ara katmanları `olcer/bezel.webp`, `dial.webp` (oyunda birleşik `face.webp`),
  kullanılmayan `sahne/arka_yumusak.jpg`, ses denetim sayfaları, kit sürüm/boya json'ları.
- **Mağaza** (`store-art/`): parlak `bg-3x4.png` + şeffaf `fg-3x4.png` (1224×1632), `bg-16x9.png` + şeffaf `fg-16x9.png` (1920×1080).
  Başlık yok, editör ekler. Izgara testi `qa/kapak/izgara.jpg` (`kapak-izgara.py izgara`).

## Modlar (oyunda, replay'de, index.json'da aynı)
Base (1×) · Swamp Fire (`ante`, 2×, aç/kapa; BONUS düdüğü daha sık) · One Jug (`onejug`, 60×, aç/kapa, tek spin: kapak açık 7×8,
gösterge yüksekten başlar, en az 12× öder) · Full Boil (`fullboil`, 104×, alım, 10 bedava spin, basınç hiç düşmez, pencere 7×8'e açılır,
gösterge ×500'e çıkar) · Bayou Proof (`bayouproof`, 305×, alım, 12 bedava spin, her kazanan küme termometreyi kalıcı +1 ısıtır: kazanç × gösterge × Heat) ·
Mystery Jug (`mystery`, 270×, aç/kapa; satın alma spininde düşen BONUS sayısı sonucu belirler: %60 Full Boil / %32 Bayou Proof /
%8 gizli Hundred Proof; kart yok, hiç boş çıkmaz). Hundred Proof gizli, satın alınamaz (5+ BONUS ya da Mystery Jug).

## Replay için örnek kimlikler (motordan bulundu, `checks.js` `kurulum` aynı kimlikleri oynadı)
base: kayıp 3, kazanç + Pressure Boil 1 (1,2×), kuruşlu kazanç 2 (0,55×), büyük kazanç 1469 (26,55×), Full Boil 10000006 (2,75×),
büyük bonus 10000001 (75,3×) · ante: kayıp 6, kazanç 1 (0,85×) · onejug: 1 (13,45×) · fullboil: 1 (14,4×), maks. kazanç 5623 (5.000×) ·
bayouproof: 1 (1.163,4×) · mystery: Full Boil 1 (24,35×), Bayou Proof 10000001 (370,7×), Hundred Proof 20000001 (1.133,15×).

## Kit
ui-core 0.4.0 + buns görünümü 3.3.0; `game/ui`, `game/sahne`, `game/ses`, `game/rgs` kit kopyaları bayt bayt güncel (`checks.js kurulum`).

## Test sonuçları
- `node tools/checks.js` tam koşu: **205 kontrol, 0 hata** (gerçek sahne, sahte RGS). Oyuna özel gruplar: Pressure Boil (iğne çentiği, kapak
  kalkışı, 7×8), onejug, mystery (kart yok, BONUS sayısı = sonuç), kademe (EPIC), kart (bonus girişi/toplamı ve büyük kazanç 3 boyutta),
  dikey, maskot (timsah 3 boyut × 8 durumda ekrandan çıkmıyor), temizlik. Para: bakiye/bahis 2 ondalık (kesilir), kazanç tam
  ($0.055, büyük kazanç kartı $2.655). Social tarama temiz (816 metin), XGC/XSC'de "$" yok. Kurallar ödeme tablosu 70 hücre.
- `tools/ui-olcum.js`: buns, 10 boyut, 820 kontrol, 0 hata. Kit kabuk-test (oyunun kopyasıyla): popout 112/112 (400×225, 640×360 dahil).
- `tools/kanit.js`: 6/6 (klip denetimi ihlal yok; şeritler; maskot; geçiş; boşta hareket; renk ölçümü).
  Boşta bar dışı en kötü 1 sn durağan blok %6,1 (sınır %12). Timsahın 11 klibi dikeyde tam boy: `qa/maskot/uc-pozlar-720x1280.jpg`.
- Yerleşim (şef 4 Ara düzeltmesi): pencere ekran boyuna göre ölçeklenir. 1280×720'de taban 7×6 hücre **84 px** (önce 57), 7×7 ~73,
  7×8 **64 px**; Pressure Boil'da kapak kalkarken pencere 0,5 sn'de yumuşakça uzaklaşır. Fıçı çerçevesi var olan sanattan dilimlenerek
  her boya kurulur. Telefon 390×844 hücre 44 px (önce 33), popout 400×225 25 px (önce 16). checks: taban ≥ 84 px, One Jug 7×8 ≥ 60 px.
  Karşılama orta kartı tek büyük BONUS düdüğü (218×220 px). Kareler `qa/giris/`.
- İlk 30 sn: taban spinlerin %44'ünde Pressure Boil (gösterge + kapak kalkışı) açılış spininde (`report.json`).
- `eklem-denetim`: timsah 108 poz, kırmızı 0, sarı 0.
- `ses-denetim`: oyun paketi kırmızı 0 / sarı 17, arayüz paketi kırmızı 0 / sarı 7. `ses-cakisma` taban / mystery / mystery-slam /
  bonus / buyuk: ihlal yok.
- Kare hızı (başsız Edge, 1280×720, makine başka ajanlarla yüklüyken): ekran kartıyla 86–138 kare/sn (en düşük boşta);
  yazılım çizimiyle boşta 37,5, Pressure Boil spininde 39,3, büyük kazançta 46,3.
- `qa/AI-REVIEW.md` 0 FAIL (35 PASS, 6 kişi; satır numaraları güncel), `qa/STUDIO-52.md` 0 risk (36 hazır, 6 kişi). Şef tabakası `qa/SEF-TABAKA.jpg`.

## Harcama
Görsel 1,0761 $ toplam (25 çağrı; tavan 1,85; `art/gen/spend.jsonl`). Ses 2.698 / 2.700 kredi (`tools/ses-harcama.jsonl`).

## Doğrulanmayanlar
Sesler kulakla dinlenmedi; gerçek telefon, Safari/Firefox ve Studio'nun gerçek RGS'i denenmedi; 1024×576 ve 400×225 replay kartına
gözle bakılmadı; kare hızı başsız Edge'de ölçüldü ve yeni yerleşimle yeniden ölçülmedi. Kabuk-test popout ve ses denetimleri
yerleşim değişikliğinden önce koşuldu (kabuk ve ses dosyaları değişmedi).
