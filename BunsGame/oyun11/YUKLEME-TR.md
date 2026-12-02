# Rat Knotwork (BunsGame, BG32, oyun11) — yükleme notu

**2 Aralık 2026: paket hazır, Studio'ya yüklenmedi, incelemeye gönderilmedi, commit edilmedi** (birleştirme ajanı; kural: önce sahip
oynasın). Slug `rat-knotwork`, sürüm 0.1.0.

## Paket
`python tools/package-release.py [--kuru]` → `release/v0.1.0/`. Betik şu koşullar sağlanmadan paket üretmez: matematik bu motorla doğrulanmış,
son oyun değişikliğinden sonra tam `tools/checks.js` (gerçek sahne, ≥60 sonuç, hepsi geçti), `tools/ui-olcum.js buns` temiz, `tools/kanit.js`
bütün parçalar geçti, ses denetimi kırmızısız.
- `math/` → Studio **Math** (`index.json`, 6 modun `books_*.jsonl.zst` ve `lookUpTable_*_0.csv`).
- `frontend/` → **Front end** (tam checks koşusunda oyunun yüklediği dosyalar, `qa/checks/sunulan.json`).
- Boyutlar: ön yüz 485 dosya 9,4 MB (zip 7,7 MB), matematik 13 dosya 260,9 MB (zip 236 MB), mağaza görselleri 5 dosya 13,6 MB.
  Kullanılmadığı için ön yüze girmeyenler: `KITLER.json`, `ui/SURUM.json`, `ui/gorunum/boya/baslik.json`, `ui/gorunum/boya/rakam.json`.

## Modlar (motor `engine.js`, sayılar `math/report.json`)
| Mod | Ad (oyun, replay, index.json aynı) | Fiyat | RTP | Maks. kazanç sıklığı |
|---|---|---|---|---|
| base | Base game | 1× | %96,69 | 1 / 5.623.673 |
| ante | Gutter Run (aç/kapa; Rat Race ~14 kat sık) | 2× | %96,69 | 1 / 906.104 |
| squeak | Big Squeak (tek spin, düğüm gizli 8–17 fareyle; aç/kapa) | 100× | %96,69 | 1 / 10.465 |
| race | Rat Race (3 BONUS, 8 FS, ×30'dan) | 100× | %96,69 | 1 / 299.999 |
| court | Sewer Court (4 BONUS, 10 FS, her spinden önce +1 fare) | 300× | %96,69 | 1 / 18.182 |
| mystery | Mystery Grate (kartsız; düşen BONUS sayısı: Race %68,4 / Court %26,8 / King %4,8, boş yok; aç/kapa) | 300× | %96,69 | 1 / 143 |

Maks. kazanç 5.000×. **King of the Drains** (5+ BONUS ya da Mystery, en az 300×) gizli, satın alınamaz. Taban std 6,520 (BunsGame ≤ 7,5).

**Mystery taban ölçümü** (`math/mystery-taban.txt`, maliyet 300×): King en az 300×, p10 1.369×, ortanca 2.904×, fiyatın altında %0.
Rat Race sonucu p10 11,3×, ortanca 53,6×, %94,1'i fiyatın altında; Sewer Court ortanca 178,4×, %65,8'i fiyatın altında (sahibin kuralı yalnız
en üst sonuç için taban ister; karşılandı).

## Yapılan testler
- `math/verify.js`: "All checks passed." (`report.json` kontrollerinin hepsi doğru).
- `tools/checks.js` tam koşu **204/204** (sahte RGS 8872, gerçek sahne): her mod ve alım, Mystery'nin üç sonucu, Big Squeak, Gutter Run,
  ×25+ büyük kazanç ve kademeler, maks. kazanç, retrigger, SKIP, slam, turbo, otomatik, replay, yarım tur, yargı bayrakları, social mod ve
  sosyal kelime taraması, kuruş altı tutarlar (kazançlar tam, bakiye/bahis 2 ondalık), dikey düzen, maskot durumları, sayfa hatası yok.
- `tools/ui-olcum.js buns`: 10 boyut, 820 kontrol, 0 hata.
- `tools/kanit.js`: klip denetimi, şeritler, 11 maskot durumu, geçiş, hareket, görüntü ölçümü geçti (kırmızı bayrak 0); `qa/kanit/olcum.md`
  sonunda tahta yüksekliği (%81,7) ve kare hızı.
- Ses: `tools/ses-denetim.js` oyun ve UI paketi kırmızı 0 (oyun 52 olay 262 dosya sarı 19, UI sarı 7: çekim ve seviye farkları); `tools/ses-adlar.js` eksik ses adı 0.
- `qa/AI-REVIEW.md`: 35 PASS, 0 FAIL, 0 AT RISK, 6 NEEDS A HUMAN.
- Şefe kanıt kareleri: `orkestra/kanit02/BG32-{maskot,bosta,kazanc,mystery}.jpg` (`tools/kanit02.js`).

## Denenmeyenler
- Gerçek Studio RGS'i, gerçek telefon ve dokunma, Safari/Firefox.
- Sesler kulakla dinlenmedi (ElevenLabs; denetim yalnız ölçüm).
- Kare hızı gerçek ekran kartında ve görünür pencerede ölçülmedi (başsız Edge, yazılım çizimi, paylaşımlı makine).
- `qa/AI-REVIEW.md`'de "NEEDS A HUMAN" kalan 6 madde ([193], [194], [195], [217], [243], [253]) insan gözüyle bakılmadı.
- Studio'da medya (kutucuk/kapak) kurulmadı; hakem paneli koşulmadı (karar kapısı değil).
