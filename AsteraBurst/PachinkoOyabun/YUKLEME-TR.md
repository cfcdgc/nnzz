# Pachinko Oyabun v0.1.0 — Studio'ya yükleme (sahip için, adım adım)

AsteraBurst'ün 2. oyunu (AB2). Paket: `release/v0.1.0/` (`manifest.json` + üç zip). Bu dosya pakette de var.

## 1. Takım ve oyun
1. Studio'da **AsteraBurst** takımına geç (yoksa aç: takım adı `AsteraBurst`, "by AsteraWorks").
2. Yeni oyun: ad **Pachinko Oyabun**, slug **pachinko-oyabun**, kategori **Burst Games**.

## 2. Matematik (Math)
1. Files → Import files → **Math**: `PachinkoOyabun-v0.1.0-math.zip` içindeki 17 dosya (`index.json` + 8 kitap + 8 tablo).
2. Yayınla. Mod listesi (8, hepsi RTP %96,22, maks. 10.000×):

| Mod | Bedel | Ne |
|---|---:|---|
| `low` | 1× | DROP, Low risk |
| `medium` | 1× | DROP, Medium risk (oyunun açılış seçimi; Studio oynaklığı bu moddan okur, std 13,05) |
| `high` | 1× | DROP, High risk |
| `low_ante` / `medium_ante` / `high_ante` | 1,5× | Wide Tulip açık DROP |
| `fever` | 100× | satılan Fever |
| `kakuhen` | 300× | satılan Kakuhen |

Oyabun's Jackpot ayrı mod değildir (doğal gelir, satılmaz).

## 3. Ön yüz (Front)
1. Files → Import files → **Front end**: `PachinkoOyabun-v0.1.0-frontend.zip` (kök: `index.html`).
2. Yayınla, **Play Game** ile birkaç DROP at; Fever/Kakuhen'i bir kez satın al (bakiye izin veriyorsa).

## 4. Kapak ve kutucuk (`store-art` zip'i, kaynak `store/`)
Medya editöründe ayrı katmanlar: 3:4 kutucuk = `bg-3x4.png` (arka) + `fg-3x4.png` (yakuza, saydam); 16:9 kapak = `bg-16x9.png` + `fg-16x9.png`.
Başlığı editör ekler (görsellerde yazı yok). `kapak-taslak*.png` yalnız taslak, yüklenmez.

## 5. Sahibin kararları
- **Ödeme modeli** (kârdan pay / garanti): senin kararın. Matematik kârdan pay bandında (%96,15–96,30) kuruldu.
- İncelemeye gönderme zamanı (AsteraBurst'ün o haftaki Yeni Çıkanlar hakkı).

## 6. Denenmeyenler (bilmen gerekenler)
- Gerçek Studio RGS'i (yalnız yerel sahte RGS ile test edildi), gerçek telefon, Safari/Firefox.
- **Sesler kulakla dinlenmedi** (yalnız ölçüldü: `qa/ses/`); müzik döngüleri de dinlenmedi.
- Kare hızı başsız Edge'de `--use-gl=angle` ile ölçüldü (boşta 164,7 fps, büyük kazançta 162 fps, p95 6,7 ms: `qa/kanit/fps.json`); GPU'lu görünür pencerede, gerçek telefonda değil.
- Pakette kit ui-core 0.3.0 + AsteraBurst görünümü 1.0.1 (FEATURES düğmesi) var; Studio'da bar görünümüne bir kez bak.
- Ön yüz 351 dosya, 9,6 MB; matematik 17 dosya, 172,9 MB; store-art 16,5 MB (`kapak-taslak*.png` yalnız taslak).
- Özel turlar (Fever/Kakuhen/Jackpot) sahne içinde oynar: kit kartı ve LEFT sayacı yok; adı kitin kısa bildirim şeridinde 1,8 sn görünür.
  Bu yüzden otomatik oyunun "özel tur başlayınca dur" seçeneği bu oyunda etkisiz (kit isteği yazıldı).
