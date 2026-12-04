# Seance Scrawl v1.0.0 — Studio'ya yükleme (şef ve sahip için, adım adım)

Bu klasör (`release/v1.0.0/`) paketleme betiğinin kapılarından geçti: matematik doğrulandı (`verify.js` "All checks passed.", her kitap
okundu), tam davranış testi, 10 boyut arayüz ölçümü, kanıt paketi ve ses denetimi kırmızısız. **Yükleme ve incelemeye gönderme şefin işi
(4 Aralık gecesi sahip izni, ORTAK-4aralik §2 madde 23).**

## 1. Takım ve oyun
1. Studio'da **AsteraWorks** takımı (AWB40, AW takımının Burst oyunu; AsteraBurst takımı değil).
2. Yeni oyun: ad **Seance Scrawl**, slug `seance-scrawl`. Kategori **Burst Games**.

## 2. Matematik (Math)
- `math/` klasörünü yükle (`SeanceScrawl-v1.0.0-math.zip` içi): `index.json` + 4 mod için `books_<mod>.jsonl.zst` ve `lookUpTable_<mod>_0.csv`.
- Modlar (bedel çarpanı): `granny` 1 · `twins` 1 · `poltergeist` 1 (SPIRIT seçimi; üçü de taban bahis) · `midnight` 80 (Midnight Sitting,
  onaylı tek alım). RTP her modda **%96,25**, maks. kazanç **10.000×** (her modda doğal turla; en sık Midnight'ta 1/20.032).
- Risk sekmesini oku; şablon seçimi şefin/sahibin.

## 3. Ön yüz (Front end)
- `frontend/` klasörünü yükle (`SeanceScrawl-v1.0.0-frontend.zip` içi). Giriş dosyası `index.html`. Dış kaynak yok.
- Play Game ile birkaç tur: SPIRIT ile Granny / The Twins / Poltergeist (ya da duvardaki portreye dokun), ASK; FEATURES'tan Midnight Sitting.

## 4. Kapak ve medya (`store-art/`)
- 3:4 kutucuk: arka plan `bg-3x4.jpg` + ön plan `fg-3x4.png` (Madame, şeffaf, 1224×1632). 16:9: `bg-16x9.jpg` + `fg-16x9.png` (1920×1080).
- Görselde yazı ve çarpan yok; başlığı editör ekler. `kapak-*-onizleme.jpg` yalnız birleşik önizlemedir.

## 5. Ad ve marka
- Oyunda, kurallarda, dosya adlarında ve manifestte o ticari marka sözcüğü yok; tahta "talking board / spirit board" diye anılır
  (`tools/checks.js` her koşuda tarar).

## 6. Denenmeyenler (dürüst liste)
- Gerçek telefon, Safari, Firefox; gerçek Studio RGS'i (yalnız yerel sahte RGS ile denendi).
- **Sesler kulakla dinlenmedi** (yalnız `ses-denetim` ve `ses-cakisma` ölçümü).
- GPU'lu görünür pencerede kare hızı: ölçüm başsız tarayıcıda (boşta 1280×720 ~55, telefon ~58 kare/sn).
- [253] Mevcut seans/konuşan tahta temalı oyunlarla benzerlik araması kişi gözü ister (`qa/AI-REVIEW.md`).
