# Octopus Underhand (BunsGame, BG30, oyun 10) — yükleme notu

**Durum (2 Aralık 2026):** paket hazır, **Studio'ya yüklenmedi, incelemeye gönderilmedi, commit edilmedi.** Sahibin kuralı: önce sahip
Studio'da kendisi oynar, sonra karar verir. Studio adı ve slug: `Octopus Underhand` / `octopus-underhand` (takım `bunsgame`).

## Paket
`python tools/package-release.py` → `release/v0.1.0/`. Betik şu kapılar yeşil olmadan paket yazmaz: `math/verify.js` bu motorla geçti,
oyundan yeni tam `tools/checks.js` koşusu, `tools/ui-olcum.js buns` 10 boyutta temiz, `tools/kanit.js` kanıt paketi yeşil, ses denetimi kırmızısız,
tek marka, `index.html`'in yüklediği her dosya var.
- `frontend/` → Studio **Front end**: 406 dosya, 7,1 MB (zip 5,8 MB); geliştirme dosyaları ve kullanılmayan 36 görsel (eski kol tüpleri vb.) girmedi.
- `math/` → Studio **Math**: `index.json`, 6 modun `books_*.jsonl.zst` + `lookUpTable_*_0.csv` (13 dosya, 260 MB; zip 233 MB).
- `store-art/` → medya editörü: `bg-3x4`, `bg-16x9` (parlak, yazısız), `fg-3x4`, `fg-16x9` (şeffaf krupiye) (5 dosya, 12,3 MB).
- Yükleme parçaları (`release/_up`) üretilmedi; yüklemeden hemen önce üretilmeli (disk).

## Modlar (motor `engine.js`, sayılar `math/report.json`; ayrıntı `math/DURUM.md`)
| Mod | Ad | Fiyat | RTP |
|---|---|---|---|
| base | Base game | 1× | %96,69 |
| ante | Marked Cards (aç/kapa; Riverboat Night ~10 kat sık) | 2× | %96,69 |
| aceup | Ace Up (tek spin, 2.–3. makara as dolu, 25 hattın hepsi kazanır; aç/kapa) | 100× | %96,69 |
| river | Riverboat Night (10 FS, yapışkan aslar) | 32× | %96,69 |
| arms | All Eight Arms (8 FS, her spin 8 as) | 145× | %96,69 |
| mystery | Mystery Deck (düşen zar sayısı sonuç: %50 / %35 / %15, boş yok; aç/kapa) | 175× | %96,69 |

Maks. kazanç 5.000×. Stacked Deck (5+ zar, gizli) satılmaz, menüde yok; en az 175× öder. Taban oynaklık (Studio "Volatility") 6,782 ≤ 7,5.

## Studio adımları
Önceki BunsGame oyunlarıyla aynı yöntem (`../../AJAN-KURALLARI.md` §9): oyun listesini tam yükle → sahte `showDirectoryPicker` → oyuna ve
Files'a tıklayarak geç → parçaları aktar (çağrı başına ≤10 MB) → SHA-256 karşılaştır → Import → Math / Front end → Start upload → Publish.
Kapak: `store/` katmanları, başlığı editör yazar (`store/KAPAK.md`). Adda "&" kullanma.

## Yapılan testler (2 Aralık 2026)
- `node math/verify.js`: geçti (`checks kurulum`).
- `node tools/checks.js` tam koşu: **151 kontrol, 0 FAIL** (base, ante, her alım, Ace Up, Mystery'nin üç sonucu, gizli bonus, taban tamamlama,
  büyük ve maks. kazanç, SKIP, slam, turbo, otomatik, replay, social, 4 boyut, sahne kırılması, inceleme maddeleri). Social tarama 0 bulgu.
- `node tools/ui-olcum.js buns`: 10 boyut, 820 kontrol, 0 hata.
- `node tools/kanit.js`: denetim, şerit (11 sembol × land/win), maskot, geçiş, hareket, ölçüm: hepsi yeşil (ölçüde kırmızı bayrak 0).
- `node tools/ses-denetim.js`: kırmızı 0 (sarılar kit arayüz seslerinde ve çekimler arası seviye farkında). Ses harcaması 3.219 / 4.000 kredi.
- Öz denetim `qa/AI-REVIEW.md`: 38 PASS, 0 FAIL, 3 kişi bakacak.
- Ölçümler `qa/kanit/olcum.md`: tahta + çerçeve %80,7 (yatay), çerçeve bara girmez; ekran kartıyla ~160 fps / p95 7 ms, yazılım çiziminde ~49 fps / p95 34 ms.
- Orkestra kanıtları `orkestra/kanit02/BG30-{maskot,bosta,kazanc,mystery}.jpg`.

## Denenmeyenler
- Gerçek Studio RGS'i, gerçek telefon ve dokunma, Safari/Firefox, görünür pencerede kare hızı.
- Sesler kulakla dinlenmedi (yalnız ölçüm).
- Resimlerin içerik uygunluğu (derringer, puro) ve benzer oyun araştırması kişi işi (`qa/AI-REVIEW.md` "Kişinin bakacakları").
- Türkçe metinlerin menüye sığması ölçülmedi.
