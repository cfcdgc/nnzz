# Teeter Snacks v1.0.0: Studio'ya yükleme adımları (sahip için)

AsteraBurst'ün AB39 oyunu (Burst). Paket `release/v1.0.0/` klasöründe: `manifest.json` ve üç zip. Bu dosyanın bir kopyası da pakette.
**Yüklemeden önce 6. bölümü oku.**

## 1. Takım ve oyun
1. Studio'da **AsteraBurst** takımına geç.
2. Yeni oyun aç: ad **Teeter Snacks**, slug **teeter-snacks**, kategori **Burst Games**.
   Ad kontrolü: yasak terim yok ("Gates of", "Bonanza", "Rush", "Boosted" ve benzerleri geçmiyor).

## 2. Matematik (Math)
1. Files → Import files → **Math**: `TeeterSnacks-v1.0.0-math.zip`. İçinde 27 dosya var: `index.json`, 13 kitap ve 13 tablo (yaklaşık 53 MB).
2. Yayınla. 13 mod var, hepsinde RTP %96,40 ve maks. kazanç 5.000×:

| Mod | Bedel | Ne |
|---|---:|---|
| `goldrow1/3/5`, `candy1/3/5`, `soda1/3/5`, `chips1/3/5` | 1× / 3× / 5× | raf × atılan jeton sayısı (hapta COINS 1/3/5, makinede raf kartı) |
| `shake` | 60× | satılan özel tur: Shake The Machine |

- Oyun `soda1` ile açılır. Studio oynaklığı hangi moddan okursa okusun bütün modların RTP'si aynı.
- NIGHT SHIFT kutusu (×1.000–×5.000) ayrı bir mod değildir. Doğal turlarda düşer ve satılmaz.

## 3. Ön yüz (Front)
1. Files → Import files → **Front end**: `TeeterSnacks-v1.0.0-frontend.zip` (kökte `index.html`).
2. Yayınla. **Play Game** ile birkaç VEND at, rafı makinedeki renkli kartlardan değiştir, COINS'i 1/3/5 yap.
   Bakiye yetiyorsa Shake The Machine'i bir kez al (sağdaki SHAKE el ilanı ya da FEATURES).

## 4. Kapak ve kutucuk (`store-art` zip'i, kaynağı `art/store/`)
Medya editörü katmanları ayrı ister:
- 3:4 kutucuk = `bg-3x4.png` (arka plan) + `fg-3x4.png` (tezgâhtar kız, saydam, 1224×1632)
- 16:9 kapak = `bg-16x9.png` + `fg-16x9.png`

Başlığı editör ekler, görsellerde yazı yok. Kör tıklama ızgarası `qa/kapak/kapak-izgara.jpg`. Cevap anahtarı yanındaki `.anahtar.txt` dosyasında; ızgaraya bakmadan açma.

## 5. Sahibin kararı olanlar
- İncelemeye gönderme zamanı (AsteraBurst'ün o haftaki Yeni Çıkanlar hakkı). Kural: önce sen Studio'da oyna, sonra karar ver.

## 6. Denenmeyenler ve bilmen gerekenler
- **Sesler bu oyunun kendi sesleri.** 4 Aralık'ta yeni anahtarla ElevenLabs'te üretildi: 27 olay ve bir müzik. Harcanan 2.292 kredi, oyun tavanı 2.700. Defter: `tools/ses-harcama.jsonl`.
  - Kitin denetimi üretilen çekimlerin yarısını reddetti (fazla parlak, fazla sivri ya da çok kısık). Bu yüzden 25 çekim oyunun kendi kabul edilmiş çekimlerinden perde ve tempo kaydırılarak türetildi. Liste: `ses/kaynak/turetilen.json`.
  - Arayüz sesleri kitin AsteraBurst paketinden geliyor. Başka oyundan ses alınmadı.
  - `ses-denetim` sonucu: kırmızı 0. **Kimse kulakla dinlemedi.**
  - Ses çakışma testi (`ses-cakisma`, normal + slam + turbo + Shake + Shake slam): ihlal 0. En çok aynı anda 11 ses çaldı, sınır 12. Sonuç: `qa/ses/cakisma.json`.
- **COINS 3/5 onay kartı (Stake kuralı).** COINS ilk kez 3 ya da 5 yapılınca tur başı bedeli gösteren bir kart açılır (ör. "$5.00"). OK denince seçilir, Cancel denince 1'de kalır. COINS 1'e dönene kadar kart bir daha sorulmaz.
- Testler (yerel, 4 Aralık):
  - `tools/checks.js`: 139 kontrol, 0 hata.
  - Gerçek oyunda bar ölçümü (`tools/ui-olcum.js`): 13 boyutta 104 kontrol, 0 hata. Makine ile bar arası 1280x720'de tam 40 px. Bu boşluk kitin nefes payıyla ölçeklenir: 1920x1080'de 60 px, 400x225'te 16 px.
  - AI-REVIEW (`qa/AI-REVIEW.md`): FAIL 0, 2 madde insan gözü istiyor.
  - Kare hızı (başsız Edge, GPU açık): boşta 134 fps, büyük kazanç turunda 159 fps.
  - Hareket: ekranın %8,7'si durgun (sınır %12). Eklem denetimi: kırmızı 0.
- Ön yüz paketi 327 dosya. Kullanılmayan 4 dosya pakete girmez: `proto.html`, `KITLER.json`, `ui/SURUM.json`, `assets/art/decor/hook.webp`. Matematik paketi 27 dosya.
- Gerçek Studio RGS'i denenmedi; testler yalnızca yerel sahte RGS ile yapıldı. Gerçek telefon, Safari ve Firefox da denenmedi.
- Kare hızı başsız Edge'de ölçüldü, görünür bir pencerede ölçülmedi.
