# Foldwing Airmail v1.0.0: Studio'ya yükleme adımları (sahip için)

AsteraWorks'ün AWB41 oyunu (Burst, AsteraWorks takımı, bar `burst-aw`). Paket `release/v1.0.0/` klasöründe: `manifest.json` ve üç zip.
Bu dosyanın bir kopyası da pakette. **Yüklemeden önce 6. bölümü oku.** Kural (`once-sahip-oynasin`): yükle ama onaya gönderme; önce sen oyna.

**Durum (4 Ara 2026):** Studio'ya yüklendi (astera-works, Front v1 + Math v1 = bu paket) ve **4 Ara onaya gönderildi** (Only on Stake). Sonuç bekleniyor.

## 1. Takım ve oyun
1. Studio'da **AsteraWorks** takımına geç.
2. Yeni oyun aç: ad **Foldwing Airmail**, slug **foldwing-airmail**, kategori **Burst Games**.
   Ad kontrolü: yasak terim yok ("Gates of", "Bonanza", "Rush", "Boosted", "Megaways" ve benzerleri geçmiyor).

## 2. Matematik (Math)
1. Files → Import files → **Math**: `FoldwingAirmail-v1.0.0-math.zip` (`index.json`, 10 kitap, 10 tablo).
2. Yayınla. 10 mod var, hepsinde RTP %96,22 ve maks. kazanç 10.000× (`math/report.json`):

| Mod | Bedel | Ne |
|---|---:|---|
| `dart`, `dart3`, `dart5` | 1× / 3× / 5× | DART katlaması, 1/3/5 mektup (pilde LETTERS 1/3/5) |
| `glider`, `glider3`, `glider5` | 1× / 3× / 5× | GLIDER katlaması (oyun `glider` ile açılır) |
| `stunt`, `stunt3`, `stunt5` | 1× / 3× / 5× | STUNT katlaması |
| `express` | 90× | satılan özel tur: Express Post (beş mektup, hiçbiri ıskalamaz) |

- Air Mail (×1.000–×10.000) ayrı mod değildir; doğal uçuşun bir sonudur, satılmaz.
- Studio'nun oynaklık (Volatility) okuması hangi moddan olursa olsun bütün modların RTP'si aynı.

## 3. Ön yüz (Front)
1. Files → Import files → **Front end**: `FoldwingAirmail-v1.0.0-frontend.zip` (kökte `index.html`).
2. Yayınla. **Play Game** ile birkaç FLY at; tepsideki kâğıt uçaklara dokunup katlamayı değiştir (duvardaki değerler döner),
   LETTERS'ı 1/3/5 yap. Bakiye yetiyorsa Express Post'u bir kez al (tepsinin yanındaki kırmızı etiket ya da FEATURES).

## 4. Kapak ve kutucuk (`store-art` zip'i, kaynağı `store/`)
Medya editörü katmanları ayrı ister:
- 3:4 kutucuk = `bg-3x4.png` (parlak posta salonu) + `fg-3x4.png` (Mr. Quill ve kâğıt uçaklar, saydam, 1224×1632)
- 16:9 kapak = `bg-16x9.png` + `fg-16x9.png`

Başlığı editör ekler, görsellerde yazı yok. Kör tıklama ızgarası `qa/kapak/kapak-izgara.jpg`; cevap anahtarı yanındaki `.anahtar.txt`
dosyasında, ızgaraya bakmadan açma. Ayrıntı `store/KAPAK.md`.

## 5. Sahibin kararı olanlar
- İncelemeye gönderme zamanı (AsteraWorks'ün o haftaki Yeni Çıkanlar hakkı). Önce Studio'da oyna, sonra karar ver.

## 6. Denenmeyenler ve bilmen gerekenler
- **Sesler bu oyunun kendi sesleri** (ElevenLabs, 34 olay, olay başına 3–5 çekim, bir müzik; defter `tools/ses-harcama.jsonl`, 2.503 kredi,
  4 Ara tavanı 2.700). Arayüz sesleri kitin AsteraWorks paketinden. **Kimse kulakla dinlemedi**; yalnız ölçüldü (`ses-denetim` kırmızı 0,
  `ses-cakisma` 6 koşu: normal, kitin turbo koşusu, süper turbo (`turbo-url`), Express Post düz / süper turbo / anında durdurma;
  hepsinde ihlal 0, `qa/ses/cakisma-ozet.json`). Express'te üst üste binen `slide_in` sesi 4 Ara'da düzeltildi.
- Gerçek Studio RGS'i denenmedi; testler yerel sahte RGS ile. Gerçek telefon, Safari ve Firefox denenmedi.
- Kare hızı başsız Edge'de ölçüldü (ekran kartıyla 1280×720'de ortalama 162 kare/sn; yazılım çizimiyle 36–47), görünür pencerede ölçülmedi.
- Uçuşun yolu, vantilatör itişi, avizeden sekme, rüzgâr anı yalnız görüntüdür; sonucu tur başlarken kitap belirler (kurallarda yazılı).
