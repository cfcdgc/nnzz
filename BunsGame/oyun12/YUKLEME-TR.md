# Chameleon Showcase (BunsGame, BG36, oyun 12) — yükleme notu

**Durum (4 Aralık 2026):** **4 Ara onaya gönderildi** (koordinatör): Studio `bunsgame/chameleon-showcase`, Math v1 + Front v2 (yeni
karşılama kartı), Only on Stake, %7,5 Guaranteed; kapak gradyanı `#a8236f`, başlık genişliği 2. Sonuç bekleniyor.
Studio adı ve slug: `Chameleon Showcase` / `chameleon-showcase` (takım `bunsgame`).

## Paket
`python tools/package-release.py` → `release/v1.0.0/`. Betik şu kapılar yeşil olmadan paket yazmaz: `math/verify.js` bu motorla geçti,
oyundan yeni tam `tools/checks.js` koşusu, `tools/ui-olcum.js buns` 10 boyutta temiz, `tools/kanit.js` kanıt paketi yeşil, ses denetimi kırmızısız,
tek marka, `index.html`'in yüklediği her dosya var.
- `frontend/` → Studio **Front end** (dosya sayısı ve boyut `release/v1.0.0/manifest.json`'da; kullanılmayan görseller girmez).
- `math/` → Studio **Math**: `index.json`, 6 modun `books_*.jsonl.zst` + `lookUpTable_*_0.csv` (13 dosya).
- `store-art/` → medya editörü: `bg-3x4` (1224×1632), `bg-16x9` (parlak mücevher butiği, yazısız), `fg-3x4`, `fg-16x9` (şeffaf, maskeli bukalemun).
  Başlığı editör yazar; ön planda yazı ve çarpan yok.
- Paket: ön yüz 358 dosya 6,3 MB (11 kullanılmayan dosya girmedi), matematik 13 dosya 201,2 MB, mağaza 5 dosya 15,0 MB;
  zip'ler `release/v1.0.0/*.zip`. Yükleme parçaları (`release/_up`) üretilmedi; yüklemeden hemen önce üretilmeli (disk).

## Ön yüz güncellemesi (4 Aralık 2026, aynı sürüm v1.0.0)
Studio'da math v1 + front v1 kurulu. Bu pakette **yalnız ön yüz değişti**: karşılama ekranının orta kartı ("3 Bonuses") artık üç
plakadan oluşan ince şerit değil, kartı dolduran tek büyük BONUS sireni (var olan sanat). Matematik ve mağaza dosyaları aynı; Studio'da
yalnız Front end yeniden yüklenir. Kareler: `qa/giris/giris-1280x720.jpg`, `giris-390x844.jpg`, `giris-400x225.jpg`.

## Modlar (motor `engine.js`, sayılar `math/report.json`)
| Mod | Ad | Fiyat | RTP |
|---|---|---|---|
| base | Base game | 1× | %96,69 |
| ante | Inside Job (aç/kapa; Lights Out ~7 kat sık: 1/181 → 1/26) | 2× | %96,69 |
| onesmash | One Smash (tek tur, Smash Round ile açılır) | 70× | %96,69 |
| lights | Lights Out (10 FS, dilin bıraktığı WILD'lar kalır) | 29× | %96,69 |
| crown | Crown Room (12 FS, her yeni WILD alarm zilini bir basamak çıkarır; zil hiç düşmez) | 93× | %96,69 |
| mystery | Mystery Case (her zaman bonus; düşen siren sayısı: %57 Lights / %35 Crown / %8 Blue Heart; aç/kapa) | 109× | %96,69 |

Maks. kazanç 5.000×. Blue Heart (5 siren, gizli) satılmaz: 100× ile açılır, sonra WILD'lar kalır ve zil çalar. Smash Round: tabanda 6+ elmas.
Mystery Case'in en üst sonucu fiyatın altında ödemez (en az 112,40×). Taban oynaklık (Studio "Volatility") 6,964 ≤ 7,5 (Buns: Low).

## Studio adımları
Önceki BunsGame oyunlarıyla aynı yöntem (`../../AJAN-KURALLARI.md` §9): oyun listesini tam yükle → sahte `showDirectoryPicker` → oyuna ve
Files'a tıklayarak geç → parçaları aktar (çağrı başına ≤10 MB) → SHA-256 karşılaştır → Import → Math / Front end → Start upload → Publish.
Kapak: `store/` katmanları. Adda "&" kullanma.

## Yapılan testler (4 Aralık 2026)
- `node math/verify.js`: geçti (`checks kurulum`).
- `node tools/checks.js` tam koşu: **99 kontrol, 0 FAIL** (taban, dil WILD, kuruş altı, bonus + tekrar tetikleme, SKIP, slam, turbo, otomatik,
  alım, Inside Job, replay, social, büyük ve maks. kazanç, 4 boyut, Smash Round ve One Smash, sahne kırılması, temizlik). Social tarama temiz.
- Öz denetimler: `qa/AI-REVIEW.md` (0 FAIL, 3 kişi bakacak), `qa/STUDIO-52.md`.
- Ses: 1.810 / 2.700 kredi (`tools/ses-harcama.jsonl`); `tools/ses-denetim.js` kırmızı 0 (sarılar). Görsel: 0,945 / 1,85 $.

## Son koşu (4 Aralık 2026, oyunun son hali)
| Test | Sonuç | Dosya |
|---|---|---|
| `tools/checks.js` tam koşu | **99 kontrol, 0 FAIL** (social tarama temiz, para: bakiye/bahis 2 ondalık kesilir, kazanç tam `$0.265`) | `qa/checks/checks.json` |
| `tools/ui-olcum.js buns` | 10 boyutta 820 kontrol, **0 FAIL** | `qa/ui-olcum/buns/ozet.txt` |
| `tools/popout-oyun.js` (400×225, 640×360 dahil 8 boyut) | **48 / 0** | `qa/popout/ozet.txt` |
| `tools/kanit.js` | **6/6** (denetim, şerit, maskot, geçiş, hareket, ölçüm) | `qa/kanit/kanit.json` |
| Boşta durağan blok (4 sn, 10 kare/sn) | hiç kıpırdamayan %8,5; en kötü 1 sn %10,4; **bar dışı %6,1** (≤ %12) | `qa/kanit/hareket.txt` |
| Kare hızı (başsız Edge, GPU, 1280×720) | boşta **150 fps** (p95 11,4 ms), büyük kazanç kartı + kutlama **161 fps** (p95 7,9 ms) | `qa/kanit/fps-gpu.json` |
| Tahta + çerçeve dikey payı (1280×720) | **%82,2** (≥ %74) | `checks boyut` yerleşim |
| `eklem-denetim` | kırmızı **0**, sarı 1 | `qa/eklem/eklem.txt` |
| `ses-cakisma.js` taban/mystery/mystery-slam/bonus/büyük | **0 ihlal** | `qa/ses/cakisma.json` |
| `ses-denetim` | kırmızı 0 (sarılar var) | `qa/ses/ozet.json` |
| Şef tabakası | 13 kare: karşılama, boşta, dil kazancı, Smash Round, büyük kazanç, bonus girişi, Lights Out, maskot tam boy (dinlenme, çekiç), alım menüsü, telefon, popout, kapak | `qa/SEF-TABAKA.jpg` |
| Paket | ön yüz 358 dosya 6,3 MB, matematik 13 dosya 201,2 MB, mağaza 5 dosya 15,0 MB | `release/v1.0.0/` |

## Denenmeyenler
- Gerçek Studio RGS'i, gerçek telefon ve dokunma, Safari/Firefox, görünür (gerçek) pencerede kare hızı (ölçüm başsız Edge'de).
- Sesler kulakla dinlenmedi (yalnız ölçüm).
- Tema uygunluğu (hırsızlık) ve benzer oyun araştırması kişi işi (`qa/AI-REVIEW.md` "Kişinin bakacakları").
