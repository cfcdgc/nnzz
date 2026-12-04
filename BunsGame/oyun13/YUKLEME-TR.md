# Hyena Overdue v1.0.0 (BG38, BunsGame oyun 13): yükleme notu

Paket: `release/v1.0.0/` (`manifest.json`; `frontend/` 375 dosya 8,2 MB, `math/` 13 dosya 227 MB, `store-art/` 9 dosya; üçünün zipi). Studio'ya yükleme ve incelemeye
gönderme şefin/sahibin işi; kural gereği sahip önce Studio'da kendisi oynar. Bu ajan yüklemedi, göndermedi, commit etmedi.

## Ne yüklenecek
- **Matematik** (`math/`): `index.json` + 6 mod için `lookUpTable_<mod>_0.csv` ve `books_<mod>.jsonl.zst`. RTP her modda %96,69,
  maks. kazanç 5.000×. Doğrulama `math/verify.js` (tam doğrulama geçti, `math/validation.json`). Studio oynaklığı (taban tablo std)
  yerel taklitte **6,114** (Buns sınırı 7,5).
- **Ön yüz** (`frontend/`): `index.html` kökte. Tam davranış koşusunda yüklenen dosyalar + `assets/art/sym`, `assets/art/bonus`,
  `assets/art/giris`, `assets/art/fx` (kodun adla kurduğu resimler).
- **Mağaza** (`store-art/`): `bg-3x4.png` + şeffaf `fg-3x4.png` (1224×1632), `bg-16x9.png` + şeffaf `fg-16x9.png` (1920×1080).
  Başlık yok, editör ekler. Editöre yalnız dört PNG katmanı yüklenir; `onizleme-*`, `kapak-izgara.jpg` ve anahtar dosyası iç kontrol içindir. Gradyan önerisi `#8A1E1A` (ikinci seçenek `#2C3A55`). Ayrıntı `store/KAPAK.md`, ızgara testi `store/kapak-izgara.jpg`.

## Modlar (oyunda, replay'de, index.json'da aynı)
Base (1×) · Late Notice (`latenotice`, 2×, aç/kapa ante) · Final Notice (`finalnotice`, 75×, tek spin: büyük faizli LATE FEE damgaları) ·
Tow Night (`townight`, 100×, alım) · Impound (`impound`, 300×, alım) · Mystery Lot (`mysterylot`, 260×, aç/kapa; satın alma spininde düşen
BONUS sayısı sonucu belirler: %60 Tow Night / %32 Impound / %8 Repo King). Repo King gizli, satın alınamaz.

## Replay için örnek kimlikler (motordan bulundu)
base: kayıp 3, kazanç 8, büyük kazanç (38×) 1094, Tow Night 10000001, Repo King 30000001 · latenotice: 1 · finalnotice: 1 ·
townight: 1, maks. kazanç 38915 · impound: maks. kazanç 230 · mysterylot: 1 (Tow Night).

## Kit
ui-core 0.4.0 + buns görünümü 3.3.0 (`kit-kur buns --tam --ikinci yok`); sahne, ses ve rgs kit kopyaları bayt bayt güncel.

## Test sonuçları
- `node tools/checks.js` tam koşu: **127 kontrol, 0 hata** (gerçek sahne, sahte RGS). Oyuna özel gruplar: haciz (vinç kancası sembolü çekip
  götürür), mystery, repo, notice, popout (400×225 / 640×360 / 800×450: menü, onay, ayarlar, kurallar). Para: bakiye/bahis 2 ondalık
  (kesilir), kazanç tam (alt-sent). Social tarama temiz, XGC'de "$" yok.
- `tools/ui-olcum.js`: buns, 10 boyut, 820 kontrol, 0 hata.
- `tools/kanit.js`: 6/6 (klip denetimi ihlal yok; şeritler; maskot; geçiş; boşta hareket; renk ölçümü kırmızı bayrak 0).
  Boşta 4 sn'de hiç kıpırdamayan blok %3,3, en kötü 1 sn %12,2.
- `eklem-denetim`: sırtlan 117 poz, kırmızı 0, sarı 1 (spin klibinde ön kol kısa an gövdeye yakın).
- `ses-denetim`: kırmızı 0, sarı 12 (gerekçeler `art/ses/NOTLAR.md`). `ses-cakisma` taban / mystery / mystery-slam / bonus / buyuk: ihlal yok.
- Kare hızı (başsız Edge, ekran kartıyla, 1280×720): boşta ~137, spin ~136, bonus ~133 kare/sn (p95 ≤ 16,9 ms).
- `qa/AI-REVIEW.md` 0 FAIL, `qa/STUDIO-52.md` 0 risk. Şef tabakası `qa/SEF-TABAKA.jpg`.

## Harcama
Görsel 0,7602 $ (tavan 1,85; `art/gen/spend.jsonl`). Ses 1.695 / 2.700 kredi (`tools/ses-harcama.jsonl`): 17 olay kodla sentez,
ElevenLabs yalnız kimlik olaylarına ve iki müziğe.

## Doğrulanmayanlar
Sesler kulakla dinlenmedi; gerçek telefon, Safari/Firefox ve Studio'nun gerçek RGS'i denenmedi; 400×225 replay kartına gözle bakılmadı.
