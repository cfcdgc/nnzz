# Fizz Lab — AsteraWorks

v0.7.0: 6×5 küme oyunu. 8+ eş sembol kazanır, patlayan sembollerin yerine yenileri düşer. Orblar toplanıp dönüş kazancını çarpar; Golden Orb 5 toplam tumble ile 25.000× maksimumu ateşler.

Başlamak için `play.bat` veya `game/index.html` kullan. Yerel RGS testi için `npm run mock` ve `http://localhost:8787/?sessionID=demo&rgs_url=localhost:8787&lang=tr` adresini aç.

- [Yayına verme rehberi](C:/Users/cifci/Desktop/asteraworks/FizzLab/PUBLISH.md)
- [Son kontroller](C:/Users/cifci/Desktop/asteraworks/FizzLab/qa/SON-KONTROLLER-TR.md)
- [Kapaklar (kodla çizilmiş)](C:/Users/cifci/Desktop/asteraworks/FizzLab/art/README.md)

## Oyun

Mystery onaylandıktan sonra kapatılana kadar yeni dönüşlerde seçili kalır. Kazanç sayımı dokunarak hızlandırılır; hazır toplam Collect veya arka plana dokunarak kapatılır.

Lab: 10 FS / stage 0. Super: 7 FS / stage 1. Hidden: 8 FS / stage 1 ve kalıcı Lab çarpanı (kazancı çarpan her orb eklenir, bonus boyunca kalır). Hidden, 5 Bonus veya Mystery ile açılır; satın alınamaz. Yetersiz bakiyede hiçbir yol play göndermez.

Stage geçişleri 50 / 60 / 70 / 80 ek patlayan sembol ister. Ödüller +2 / +3 / +3 / +4 FS ve artan orb değerleridir; ödüller rail'de her bölmenin sonundaki madalyonda yazar. İlk üç yükseltme en düşük kalan sembolü çıkarır. Satın alınan Lab'lerin %61'i stage geçmeden biter.

Maliyetler temel bahse göre Base 1×, Catalyst 3×, Orb Storm 150×, Lab 250×, Super 500×, Mystery 750×. Altı modun yayımlanan RTP'si yuvarlandığında %96,50; tur maksimumu 25.000× temel bahis. Mystery içindeki Hidden ortalaması 1.505×, Super'ın 3,4 katıdır; tek tur için ödeme garantisi değildir.

## Dosyalar

| Yol | İşlev |
|---|---|
| `engine.js` | Deterministik oyun kuralları ve parametreler |
| `game/` | Yüklenecek statik önyüz; aynı motor, yerel fontlar ve RGS istemcisi |
| `math/run.js` | Book/lookup üretimi ve ağırlıklı RTP kalibrasyonu |
| `math/verify.js` | Bütün book/CSV kayıtlarının, uint64 ağırlıkların, RTP'nin ve bonus olaylarının bağımsız doğrulaması |
| `math/report.json` | Dağılım, stage oranları ve ortalama ödemeler |
| `math/validation.json` | Son bağımsız doğrulama |
| `publish/` | 6 book, 6 lookup ve 1 index; tamamı oluşturuldu |
| `tests/` | 16 motor, para, dil ve RGS testi |
| `art/` | Kodla çizilmiş kapak kaynağı (`art.html`) ve PNG çıktılar |
| `qa/` | Tarayıcı kanıtları, görseller ve son kontrol raporu |
| `tools/package-release.py` | Doğrulanmış önyüz/matematik/kapak ZIP'leri ve SHA-256 manifesti |

## Komutlar

```powershell
npm test
npm run verify
npm run release
```

Kurallar değişirse `npm run math` ve `npm run replays` ile bütün matematiği yeniden oluştur. Matematik ve önyüzü aynı sürüm olarak yükle. Node 22.15+ gerekir; mevcut test ortamı Node 24.19.0'dır. Görsel dışa aktarma ve paketleme Python 3 kullanır; üçüncü taraf paket gerekmez.

Son yerel sonuç (16 Ekim 2026): 16 test geçti; 600.036 book/CSV satırı doğrulandı (All checks passed); Engine öz-denetim listesi `qa/SON-KONTROLLER-TR.md`'de. Gerçek üretim RGS, gerçek Safari ve katalog/orijinallik kontrolü Studio gönderiminden önce tamamlanmalıdır.
