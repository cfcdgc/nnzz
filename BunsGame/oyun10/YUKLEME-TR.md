# Octopus Underhand (BunsGame, BG30, oyun 10) — yükleme notu

**4 Aralık 2026: v0.3.4 — Engine Support Issue "Popout S/L" düzeltmesi; yalnız Front değişti.** Kit ui-core 0.3.6 → 0.3.7 (studio-kit 52026d9, `kit-kur.js buns oyun10 --tam --ikinci yok`): `ui/arayuz.js`, `ui/arayuz.css` (sığmayan menü önce açıklama/oynaklık satırını gizler, son çare gövdeyi kaydırır; 400×225'te alım menüsünün ikinci sırasındaki BUY kesikti). `rgs/money.js`, `sahne/efekt.js`, `sahne/kukla.js` yalnız satır sonu (CRLF→LF, kitle bayt bayt). Oyun kodu, sanat, ses, engine.js, math/, publish/ değişmedi; Math v0.3.3 = Studio Math v2. Kanıt `qa/popout-5aralik.jpg`.
Testler: `tools/checks.js` tam 161/161 (sosyal tarama temiz), `tools/ui-olcum.js buns` 820/0, kit `kabuk-test popout --gorunum buns` 112/112; gerçek oyunda fare tıklamasıyla 400×225 ve 640×360: alım menüsünün 5 düğmesinin hepsi onayı açar, onay/ayarlar/kurallar tam görünür, yükleme, spin, Riverboat Night alımı + bonus sonuna kadar, replay çalışır (scratchpad `popout-oct.js`; 320×180, 225×400, 270×480, 360×640, 800×450'de kurallar/alım panelinde 1–3 px'lik alt taşma ya da uzun paragrafın kaydırılan kutuda kalması ölçüldü, popout boyutu değil; kitin `ui-olcum` ölçümü bu boyutlarda temiz, eski kitle karşılaştırılmadı). Paket `release/v0.3.4/` (ön yüz 419 dosya, özet `e43e4fe6…498de8a`; Studio farkı 5 yükle / 414 aynı). **Studio'ya yüklenmedi**: Import → Front end panelinde "Publish after upload"/Start upload tıklaması ajanın izin denetiminde reddedildi (4 Ara).

**Önceki durum (3 Aralık 2026, v0.3.3):** paket hazır, **Studio'ya yüklenmedi, incelemeye gönderilmedi, commit edilmedi.** Sahibin kuralı: önce sahip
Studio'da kendisi oynar, sonra karar verir. Studio adı ve slug: `Octopus Underhand` / `octopus-underhand` (takım `bunsgame`).

## Paket
`python tools/package-release.py` → `release/v0.3.4/` (v0.1.0, v0.2.0, v0.3.0–v0.3.3 klasörleri eski). Betik şu kapılar yeşil olmadan paket yazmaz: `math/verify.js` bu motorla geçti,
oyundan yeni tam `tools/checks.js` koşusu, `tools/ui-olcum.js buns` 10 boyutta temiz, `tools/kanit.js` kanıt paketi yeşil, ses denetimi kırmızısız,
tek marka, `index.html`'in yüklediği her dosya var.
- `frontend/` → Studio **Front end**: 419 dosya, 8,4 MB; geliştirme dosyaları ve kullanılmayan 36 görsel (eski kol tüpleri vb.) girmedi.
- `math/` → Studio **Math**: `index.json`, 6 modun `books_*.jsonl.zst` + `lookUpTable_*_0.csv` (13 dosya, 259,9 MB).
- `store-art/` → medya editörü: `bg-3x4`, `bg-16x9` (parlak, yazısız), `fg-3x4`, `fg-16x9` (şeffaf krupiye) (5 dosya, 12,3 MB).
- Yükleme parçaları (`release/_up`) üretilmedi; yüklemeden hemen önce üretilmeli (disk).

## v0.3.3'te ne değişti (yalnız ön yüz; Math v0.2.0 ile bayt bayt aynı)
- **Görsel denetim 5. tur (1 kırmızı):** çarpan sayımında her as kendi rozetindeki çarpanı tutara uçurur (önce hattın çarpımı "×4" bir
  "×2" kartından kalkıyordu: kartta iki farklı çarpan). Telefonda büyük rozet kartın içinde. Tutar etiketi WILD kartının üstüne binmez.

## v0.3.2'de ne değişti (yalnız ön yüz; Math v0.2.0 ile bayt bayt aynı)
- **Görsel denetim 4. tur (1 kırmızı):** telefonda Mystery'den sonra WILD kartındaki "×N" rozeti büyütüldü (yazı en az 12 px, kartın
  içinde; masaüstü 23,6 px aynı). Telefonda Stacked girişinde FREE SPINS sayacı krupiyenin kafasının soluna alındı (kafadan 22 px ayrık).
  Mystery'de dönüşümden sonraki hat kazancı ~1,2 sn'de söner (+2 sn'de tahtada iz ve etiket yok).
- Kit ui-core 0.3.6 (değişmedi). "$4 1.28" (S16) kit tarafında, bu sürümde dokunulmadı.

## v0.3.1'de ne değişti (yalnız ön yüz; Math v0.2.0 ile bayt bayt aynı)
- **Görsel denetim 3. tur (2 yeni kırmızı):** hat kazancında sıra aslar → kollar tahtadan çekilir → hatlar ve tutar etiketi (kol artık
  etiketi örtmez; aynı spinde kolla as dağıtıldıysa ikinci süpürme yok). Stacked Deck krupiyesinin ayakları masanın keçesine ölçülerek
  oturur (`art/masa-olc.py`); telefonda gerekirse keçe üzerinde yana adım, en çok %3 küçülme.
- Kit ui-core **0.3.6** (boyalı son tutar orantılı aralık: "$2.4 1" boşluğu kalktı).

## v0.3.0'da ne değişti (yalnız ön yüz; Math v0.2.0 ile aynı)
- **Görsel denetim 2. tur (9 kırmızı):** River ve Stacked Deck krupiyeleri tek parça yeniden boyandı (8 uzuv, hepsi gövdeden); Mystery
  hat kolu krupiyenin kendi ön kolu (ekranda hep 8 uzuv); kol çizimi parça parça (katlanan dev üçgen yok); Mystery karartması
  ≤ %30 ve kazançtan sonra kalkar; Mystery sayı rozeti hücre içinde; şaşırınca puro ağızda; dikey avize kalktı.
- **Bonus toplamı oyunun kendi sahnesi** (kit 0.3.3 `sayimSahnesi`): bonusun giriş sanatı, krupiye, boyalı TOTAL WIN; tutarı kit yazar.
- Kit ui-core **0.3.5** (toplam kartı/sahnesi ekrandayken bar boş, kazanç sınırında kart turun toplamı; büyük kazanç TAP ipucu ≥11 px).
- Studio'ya yalnız Front end yüklenir (Math aynı, `math/` klasörü v0.2.0 ile aynı dosyalar).

## v0.2.0'da ne değişti (Front v2; matematikte yalnız Mystery)
- **Front v2:** kit ui-core 0.3.1; her bonusun kendi tam ekran giriş sahnesi (boyalı ad ve rakamlar, krupiye rolünde); kazanç hatları ~2 sn'de
  tamamen söner; Mystery karartması ≤ %35; hat kolu krupiyenin kökünden; maskot kolları ekran içinde.
- **Bağımsız görsel denetim düzeltmeleri (2 Ara gece):** krupiye iki boyutta aynı 8 kollu figür (kart eli kolun ucu, başın arkasındaki
  fiş yığını kalktı, 3 bacak); giriş sahnelerinde zemine basar, kollar eteğin altından çıkar, ekran ve başlık içinde kalır; All Eight Arms'ta
  8 ayrı kol; Mystery sayı rozeti BONUS yazısını kesmez; dikey lomboz yuvarlak; hatlar 1,7 sn'de söner; oyunun kendi çarpan tutarı sayarken
  bar WIN/TOTAL aynı anda aynı tutarı gösterir.
- **Matematik:** ilk tur notu "matematik değişmedi" idi; şef notuyla matematik ajanı **yalnız Mystery Deck**'i yeniden derledi (satın alma
  spininde ilk iki makarada en az 2 BONUS; oranlar %50/35/15 ve RTP %96,69 aynı, `math/DURUM.md`). Diğer 5 mod aynı. Studio'ya Math da yeniden
  yüklenmeli (yalnız `books_mystery` + `lookUpTable_mystery_0.csv` + `index.json` farklı olabilir; yükleme aracının "aynı" listesine bakılır).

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

## Yapılan testler (3 Aralık 2026, v0.3.3, kit ui-core 0.3.6)
- `node tools/checks.js` tam koşu: **161 kontrol, 0 FAIL** (önceki iki koşuda birer yük kaynaklı FAIL: maks grubunda sayfa yüklenmeden
  eval, temizlikte kare süresi 66 ms, CPU %100; üçüncü koşu temiz). `kanit.js`: hepsi yeşil.
- Hedefli çekim `orkestra/kanit03/BG30-kirpim-v6/` (Mystery, iki boy, WILD kartları 1:1): kazanç başı 2 iz / 1 etiket, +2 sn 0 / 0; her
  kartta yalnız kendi "×2" rozeti (telefonda 12 px, kartın içinde), tutar etiketi WILD kartında değil.
- Math klasörü `release/v0.2.0/math` ile bayt bayt aynı.

## Yapılan testler (3 Aralık 2026, v0.3.2, kit ui-core 0.3.6)
- `node tools/checks.js` tam koşu: **161 kontrol, 0 FAIL**. `kanit.js`: hepsi yeşil. `ui-olcum buns` v0.3.1'deki gibi (kit değişmedi).
- Hedefli çekim `orkestra/kanit03/BG30-kirpim-v5/` (iki boy + LISTE.md): Mystery sonrası WILD kartları 1:1 ("×N" yazısı telefonda 12 px,
  masaüstünde 23,6 px), Mystery kazanç başı (2 iz, 1 etiket) ve +2 sn (0 iz, 0 etiket; karartma tonu 0), Stacked girişi (kenar taşması 0,
  ayaklar keçede 11 / 29 px, telefonda sayaç kafadan 22 px ayrık), büyük kazancın sayım bittikten sonraki karesi (bar WIN dolu).
- Math klasörü `release/v0.2.0/math` ile bayt bayt aynı.

## Yapılan testler (3 Aralık 2026, v0.3.1, kit ui-core 0.3.6)
- `node tools/checks.js` tam koşu: **161 kontrol, 0 FAIL**. `ui-olcum buns`: 820 kontrol, 0 hata. `kanit.js`: hepsi yeşil.
- Hedefli çekim `orkestra/kanit03/BG30-kirpim-v4/` (iki boy + LISTE.md): hat kazancı +0..+3 sn (+2 sn'de 0 kararık hücre), büyük kazanç,
  bonus toplamı, Mystery (+2 sn'de karartma tonu 0), Stacked girişi (kenar taşması 0; ayaklar keçe kenarının 11 / 29 px altında).

## Yapılan testler (3 Aralık 2026, v0.3.0, kit ui-core 0.3.5)
- `node tools/checks.js` tam koşu: **161 kontrol, 0 FAIL** (yeni: bonus toplamı oyunun kendi sahnesi; ekranda hiçbir an 8'den çok uzuv yok).
  `ui-olcum buns`: 820 kontrol, 0 hata. `kanit.js`: hepsi yeşil. Ses denetimi: sarı (yalnız ölçüm, kulakla dinlenmedi).
- Denetim çekimleri `orkestra/kanit03/BG30-kirpim-v3/` (kit 0.3.4 ile tam set; büyük kazanç kareleri 0.3.5 ile yeniden; LISTE.md'de
  Mystery hücre karartması, bonus toplam sahnesi ve giriş sahnelerinde her kare ekran kenarı tabloları).

## Yapılan testler (2 Aralık 2026 gece, bağımsız görsel denetim turu, kit ui-core 0.3.2)
- Kit `kit-kur buns --tam --ikinci yok` ile ui-core **0.3.2** (kart sayarken bar WIN/TOTAL boş, sayım bitince kesin toplam).
- `node tools/checks.js` tam koşu: **159 kontrol, 0 FAIL** (yeni: 8 kol / 1 kart eli / 3 bacak). `ui-olcum buns`: 820 kontrol, 0 hata. `kanit.js`: hepsi yeşil.
- Denetim çekimleri `orkestra/kanit03/BG30-kirpim-v2/` (1920×990 + 390×844 + LISTE.md; ölçüm tabloları: hat +0/+1/+2/+3 sn,
  kart sayarken bar, maskot ve giriş sahnelerinde her karede ekran kenarı). Önceki denetlenen çekim `BG30-kirpim-v1/`.

## Yapılan testler (2 Aralık 2026 gecesi, v0.2.0)
- `node tools/checks.js` tam koşu: **158 kontrol, 0 FAIL** (yeni: giriş sahnesi türü, kazanç hatlarının sönmesi, Mystery ilk iki makara kuralı).
- `node tools/ui-olcum.js buns`: 10 boyut, 820 kontrol, 0 hata. `node tools/kanit.js`: hepsi yeşil. `ses-denetim`: kırmızı 0.
- Kanıt `orkestra/kanit03/BG30-{maskot,giris-river,giris-arms,giris-stacked,hat,mystery}.jpg`; görsel denetim çekimleri `orkestra/kanit03/BG30-kirpim-v2/`.
  Hat: spin sonundan 3 sn sonra tahta parlaklığı spin öncesinin %99,2'si; Mystery en koyu kare %73 (karartma ≤ %27).

## Yapılan testler (2 Aralık 2026, v0.1.0)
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
