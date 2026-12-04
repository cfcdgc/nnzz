# Rat Knotwork (BunsGame, BG32, oyun11) — yükleme notu

**3 Aralık 2026: v0.2.3 — Engine Support Issue "Popout S/L" düzeltmesi; yalnız Front değişti (3 dosya: `ui/arayuz.js`, `ui/arayuz.css` = kit ui-core 0.3.7, `oyun.js` yalnız SURUM '0.2.3'); Math v0.2.2 ile bayt bayt aynı (13 dosya, SHA-256 karşılaştırıldı).** Hakemin karesinde kısa yatay pencerede alım menüsünün ikinci sırasındaki BUY düğmeleri kesikti (kit 0.3.6 paneli 400×225'te 22 px kesiyordu). Kit 0.3.7 (studio-kit 52026d9): sığmayan menü önce açıklama/oynaklık satırını gizler, son çare gövdeyi kaydırır. Gerçek oyunda 320×180…1024×576 ve 225×400 / 270×480 / 360×640'ta alım, onay, ayarlar, kurallar: her düğme ekranda ve tıklanabilir, yazı ≥ 9 px; fare tıklamasıyla spin ve Rat Race alımı (400×225, 640×360, 225×400) 166/166; kanıt `orkestra/kanit03/BG32-popout-v0.2.3/`. `tools/checks.js` 203/203, `tools/ui-olcum.js buns` 820/0. Paket `release/v0.2.3/`. Studio'ya yüklenmedi, incelemeye gönderilmedi.

**v0.2.2 (aynı gün) — yalnız Front değişti; Math v0.2.0/v0.2.1 ile bayt bayt aynı (13 dosya, SHA-1 karşılaştırıldı).** 4. denetim düzeltmesi: telefonda bonus girişlerinde ad ve sayı biraz yukarıda, Kral biraz küçük; her karede başı yazının, ayakları "Tap to continue" pilinin uzağında (390x844 ölçüm: yazıya en az 19 px, pile en az 15 px).

**v0.2.1 (aynı gün) — yalnız Front değişti; Math v0.2.0 ile bayt bayt aynı (13 dosya, SHA-1 karşılaştırıldı).** 3. denetim düzeltmeleri: Rat Race girişinde Kral iki ayağıyla zemine iner (temas gölgesi, toz), tabelada oyunun adı; Sewer Court girişinde "S" artık taç/kulağın üstüne binmiyor; telefonda Race doruğunda fareler kenardan kesilmiyor (tam sığmayan gizlenir); telefonda "Tap to continue" ayak parmaklarından ayrık; arka plan karelerindeki hayalet altınlar boyandı. engine.js, math/, publish/ ve kit kopyaları elle değişmedi.

**v0.2.0 (aynı gün) — Front v2; Math v0.1.0'dan farklı: yalnız Mystery** (`books_mystery.jsonl.zst` ve `lookUpTable_mystery_0.csv`; Mystery 2 sütun tablosu matematik ajanınca 2 Ara yeniden üretildi, diğer 11 dosya bayt bayt aynı;
bu turda `engine.js`, `math/`, `publish/` elle değişmedi). Studio'ya yüklenmedi, incelemeye gönderilmedi, commit edilmedi. Slug `rat-knotwork`.
Bu turda: kit 0.3.6 (0.3.5 TAP ipucu + boyalı son tutar orantılı aralık) (oyunun kendi bonus toplam sahnesi `sayimSahnesi`, kart = bar = tur toplamı) + üç bonus giriş sahnesi (Rat Race / Sewer Court / King of the Drains), boru suyu ağızdan, Kral tek başlık (taç) ve
zincir+halkadan pençesiyle asılı, kayıkçı fare kaldırıldı, kazanç işaretleri spin sonunda kendiliğinden söner, Mystery karartması hafif.
(v0.1.0: 2 Aralık 2026, birleştirme ajanı.)

## Paket
`python tools/package-release.py [--kuru]` → `release/v0.2.3/`. Betik şu koşullar sağlanmadan paket üretmez: matematik bu motorla doğrulanmış,
son oyun değişikliğinden sonra tam `tools/checks.js` (gerçek sahne, ≥60 sonuç, hepsi geçti), `tools/ui-olcum.js buns` temiz, `tools/kanit.js`
bütün parçalar geçti, ses denetimi kırmızısız.
- `math/` → Studio **Math** (`index.json`, 6 modun `books_*.jsonl.zst` ve `lookUpTable_*_0.csv`).
- `frontend/` → **Front end** (tam checks koşusunda oyunun yüklediği dosyalar, `qa/checks/sunulan.json`).
- Boyutlar: ön yüz 486 dosya 10,5 MB, matematik 13 dosya 260,9 MB (zip 236 MB), mağaza görselleri 5 dosya 13,6 MB.
  Kullanılmadığı için ön yüze girmeyenler: `KITLER.json`, `assets/art/sahne/boat.webp`, `assets/art/sahne/stream.webp`, `ui/SURUM.json`, `ui/gorunum/boya/baslik.json`, `ui/gorunum/boya/rakam.json`.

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
- `tools/checks.js` tam koşu kit 0.3.6 ile **203/203** (3 Ara, v0.2.2, 4. denetim düzeltmesinden sonra; sahte RGS 8872, gerçek sahne).
  Kapsam (sahte RGS 8872, gerçek sahne): her mod ve alım, Mystery'nin üç sonucu, Big Squeak, Gutter Run,
  ×25+ büyük kazanç ve kademeler, maks. kazanç, retrigger, SKIP, slam, turbo, otomatik, replay, yarım tur, yargı bayrakları, social mod ve
  sosyal kelime taraması, kuruş altı tutarlar (kazançlar tam, bakiye/bahis 2 ondalık), dikey düzen, maskot durumları, sayfa hatası yok.
- `tools/ui-olcum.js buns` (kit 0.3.6): 10 boyut, 820 kontrol, 0 hata (ilk koşuda 2 başlık yakalanamadı: 480×270 bonus toplam, 1280×720 büyük kazanç; tekrar koşu temiz; kit v0.2.1 ve v0.2.2'de değişmedi, paket kapısı bu ölçümü geçerli saydı).
- `tools/kanit.js` (v0.2.2 sahnesiyle yeniden): klip denetimi, şeritler, 11 maskot durumu, geçiş, hareket, görüntü ölçümü geçti (kırmızı bayrak 0); `qa/kanit/olcum.md`
  sonunda tahta yüksekliği (%81,7) ve kare hızı.
- Ses: `tools/ses-denetim.js` oyun ve UI paketi kırmızı 0 (oyun 52 olay 262 dosya sarı 19, UI sarı 7: çekim ve seviye farkları); `tools/ses-adlar.js` eksik ses adı 0.
- `qa/AI-REVIEW.md`: 35 PASS, 0 FAIL, 0 AT RISK, 6 NEEDS A HUMAN.
- Şefe kanıt kareleri v0.2.2: `orkestra/kanit03/BG32-kirpim-v5/390x844/` (telefonda Race giriş kareleri, büyük kazanç; `LISTE.txt` her karede yazı-baş ve ayak-pil boşluğu), denetim `orkestra/kanit03/BG32/denetim4/DENETIM.md`.
- v0.2.1: `orkestra/kanit03/BG32-kirpim-v4/{1920x990,390x844}/` (`LISTE.txt`, Race toplam kareleri `bonus-toplam-race-*`), denetim `orkestra/kanit03/BG32/denetim3/DENETIM.md`.
- Önceki: `orkestra/kanit03/BG32-kirpim-v3/{1920x990,390x844}/` (`LISTE.txt`, `LISTE-toplam.txt`, `kirp/`; kit 0.3.6), denetim `orkestra/kanit03/BG32/denetim2/DENETIM.md`.

## Denenmeyenler
- Gerçek Studio RGS'i, gerçek telefon ve dokunma, Safari/Firefox.
- Sesler kulakla dinlenmedi (ElevenLabs; denetim yalnız ölçüm).
- Kare hızı gerçek ekran kartında ve görünür pencerede ölçülmedi (başsız Edge, yazılım çizimi, paylaşımlı makine).
- `qa/AI-REVIEW.md`'de "NEEDS A HUMAN" kalan 6 madde ([193], [194], [195], [217], [243], [253]) insan gözüyle bakılmadı.
- Studio'da medya (kutucuk/kapak) kurulmadı; hakem paneli koşulmadı (karar kapısı değil).
