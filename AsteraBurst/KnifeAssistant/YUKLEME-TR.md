# Knife Assistant v0.1.0 — Studio'ya yükleme (sahip için, adım adım)

Bu klasör (`release/v0.1.0/`) paketleme betiğinin kapılarından geçti: matematik doğrulandı, tam davranış testi, 10 boyut arayüz ölçümü,
kanıt paketi ve ses denetimi yeşil/sarı (kırmızı yok). **Yükleme ve incelemeye gönderme yalnız sahibin sözüyle.**

## 1. Takım ve oyun
1. Studio'da **AsteraBurst** takımını aç (yoksa sahip oluşturur; AsteraWorks ve BunsGame takımlarından ayrı).
2. Yeni oyun: ad **Knife Assistant**, slug `knife-assistant`. Kategori **Burst Games**.

## 2. Matematik (Math)
- `math/` klasörünü yükle (`KnifeAssistant-v0.1.0-math.zip` içi): `index.json` + 8 mod için `books_<mod>.jsonl.zst` ve `lookUpTable_<mod>_0.csv`.
- Mod listesi (Studio'da görünecek, bedel çarpanı): `base` 1 · `x5` 5 · `x10` 10 · `base_ante` 1,5 · `x5_ante` 7,5 · `x10_ante` 15 ·
  `blindfold` 100 · `firewheel` 300. RTP her modda %96,22, maks. kazanç 10.000× (doğal). Death Wheel satılmaz (mod değildir).
- Risk sekmesini oku; şablon seçimi sahibin.

## 3. Ön yüz (Front end)
- `frontend/` klasörünü yükle (`KnifeAssistant-v0.1.0-frontend.zip` içi). Giriş dosyası `index.html`. Dış kaynak yok.
- Play Game ile birkaç tur at: 1/5/10 bıçak seçimi, Gold Knives aç/kapa, FEATURES menüsünden Blindfold Act ve Fire Wheel.

## 4. Kapak ve medya (`store-art/` = `store/`)
- 3:4 kutucuk: arka plan `bg-3x4.png` + ön plan `fg-3x4.png` (asistan, şeffaf). 16:9: `bg-16x9.png` + `fg-16x9.png`.
- Görselde yazı ve çarpan yok; başlığı editör ekler. `kapak-taslak.png` yalnız taslaktır.

## 5. Sahibin kararı olanlar
- Ödeme modeli / şablon, inceleme gönderim zamanı, açıklama metni.

## 6. Denenmeyenler (dürüst liste)
- Gerçek telefon, Safari, Firefox; gerçek Studio RGS'i (yalnız yerel sahte RGS ile denendi).
- **Sesler kulakla dinlenmedi** (yalnız `ses-denetim` ölçümü; dinleme sayfası `qa/ses/oyun/dinle.html`).
- GPU'lu görünür pencerede kare hızı: ölçüm başsız tarayıcıda (bkz. `qa/kanit/olcum.md`).
