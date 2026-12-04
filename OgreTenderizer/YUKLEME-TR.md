# Ogre Tenderizer — yükleme notu (AW37, AsteraWorks)

> **Durum (4 Aralık 2026): v1.1.0 = Math v1 + Front v1, paket `release/v1.1.0/`.** v1.0.0'ı şef göndermedi (tahta küçük, ogre yalnız kafa); v1.1.0 yerleşimi baştan kurdu. Kit ui-core 0.4.0 + skin aw 3.3.0.
> **Studio (4 Aralık 2026, şef): Front v1 + Math v1 (= v1.1.0) onaya gönderildi (Only on Stake), sonuç bekleniyor.** Commit `oyunlar/2aralik` dalında.
> Tasarım `TASARIM.md`, kararlar ve "karar: ajan" listesi `SEF-NOTLARI.md`, şef tabakası `qa/SEF-TABAKA.jpg`.

## Oyun
Dağ geçidinde dev bir kasabın tütsühanesi. Tahta et rayıdır: altı askı zinciri altı sütun, semboller kancalarda asılı. 16:9'da ray
sağda (hücre 88,9 px), ogre solda bel hizasından yukarı, tahtaya dönük (kollar omuz kürkünün altından); satırını tahtaya uzanarak
kancalara saplar, kazanan hattı boydan boya keser; bonusta işaretli parçaları rayın sağ direğindeki pirinç teraziye atar. 9:16'da
ogre rayın arkasından yaslanır.
- 6×5, 30 sabit hat (Ogre's Banquet'te 6×6, 40 hat). 9 ödeyen sembol (10 J Q K A, Smoke Keg, Smoked Goose, Sausage Coil, Ham).
- **CLEAVER (WILD)** yalnız 2–6. sütun; her spin başında ogre 0–3 satır saplar, değer ×2/×3/×5/×10 (Banquet'te ×25 de); aynı hattaki
  satırlar çarpılır. İmza olay: tabanda spinlerin %17,98'i. İlk 30 sn'de kesin görünür: açılıştan 3,5 sn sonra ogre boşta bir satırı
  rayın kirişine saplar (`checks ilk30`).
- **Weigh-In** (bonusta): PRIME CUT rozetli parçalar teraziye uçar; 4/9/15/22/30 ağırlıkta Light ×2 / Heavy ×3 / Monster ×5 /
  Banquet ×10 / Feast ×25; her seviye +3 spin, spinin hat toplamı × seviye, en düşük harf bonus boyunca raydan kalkar.
- Bonuslar: **Market Day** (3 BONUS, 10 spin, Scraps'ten) · **Butcher's Dozen** (4 BONUS, 13 spin, Heavy'den, satırlar yapışkan, en çok 4) ·
  **Ogre's Banquet** (5 BONUS ya da Mystery %8, satılmaz, 15 spin, 6×6, tur en az 300×). **One Chop** tek spin: tam 3 satır, kazanan hat garanti.
- **Mystery Cut** kartsız: sonuç yalnız satın alma spininde düşen BONUS sayısıdır (1.–2. sütunda her zaman birer BONUS). Paylar tam
  %25 bonus yok · %33 Market Day · %34 Butcher's Dozen · %8 Ogre's Banquet (kurallarda yazılı). Banquet sonucu fiyatın altında ödemez (en az 300×).
- Palet: taban ve Weigh-In, Market Day/Butcher's Dozen girişi serin mint; yalnız Ogre's Banquet sıcak (amber).
- Mod adları oyunda, replay kartında ve `publish/index.json`'da aynı: base "Base game" · fresh "Fresh Cuts" (ante) · chop "One Chop" ·
  market "Market Day" · dozen "Butcher's Dozen" · mystery "Mystery Cut"; gizli "Ogre's Banquet".

## Matematik
`node math/verify.js` → "All checks passed." (`math/validation.json`). Sayılar yalnız `math/report.json`'dan; ayrıntı `math/DURUM.md`.

| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Maks. kazanç sıklığı |
|---|---:|---:|---:|---:|---:|
| base (Base game) | 1× | %96,22 | 1/2,92 | 25.000× | 1/5.778.906 |
| fresh (Fresh Cuts) | 3× | %96,22 | 1/2,87 | 25.000× | 1/1.169.336 |
| chop (One Chop) | 100× | %96,22 | 1/1 | 25.000× | 1/34.431 |
| market (Market Day) | 100× | %96,22 | 1/1 (%99,98) | 25.000× | 1/1.381.230 |
| dozen (Butcher's Dozen) | 300× | %96,22 | 1/1 | 25.000× | 1/6.761 |
| mystery (Mystery Cut) | 300× | %96,22 | 1/1,23 | 25.000× | 1/3.588 |

- Tabanda bonus 1/273 spin (Market Day 1/298,5 · Butcher's Dozen 1/4.006 · Ogre's Banquet 1/15.055); Fresh Cuts'ta 1/57.
- Studio "Volatility" (taban lookup std) 28,90 → High beklenir. Risk (yerel hesap): P(≥5.000×) en çok Mystery %0,55, P(≥10.000×) %0,15.

## Paket
`python tools/package-release.py` (önce `--kuru`, bütün kapılar yeşil) → `release/v1.1.0/`: ön yüz 440 dosya 9,5 MB, matematik 13 dosya
293,8 MB, mağaza görselleri 9 dosya 13,0 MB. Pakete girmeyen 8 dosya (kullanılmıyor): KITLER.json, ui/SURUM.json, anim/uret-*.js,
assets/art/maskot/parts.json, sahne-yer.json, logo_512.webp, sym/prime.webp. Matematik v1.0.0 ile aynı; yalnız ön yüz değişti.

## Testler (4 Aralık 2026, başsız Edge, kitin sahte RGS'i, sessiz)
- `node tools/checks.js` tam koşu: **184 kontrol, 0 hata** (`qa/checks/ozet.txt`). İlk 30 sn: ogre 3,9 sn'de boşta satır saplar (`checks ilk30`).
- Yerleşim 16:9 (1280×720): ray çerçevesi **tek başına %81,0 Y**, hücre **88,9 px**, çerçeve alanı pencerenin **%41,8**'i; ogre dinlenme
  figürü %66,4 Y (satır dahil), tahtanın solunda, aynalı, önde, sembol açıklığına girmez; 9:16'da tahtanın arkasında, başı kirişin üstünde.
- `node tools/kanit.js`: denetim, şerit, maskot, geçiş, hareket, ölçüm hepsi geçti. Barsız durgun blok en kötü 1 sn'de **%10,0** (≤ %12).
- Eklem denetimi: ogre 163 poz, **kırmızı 0**, sarı 3 (`qa/eklem/eklem.txt`, `qa/eklem/eklem-tabaka.jpg`). Klip denetimi ihlal 0.
- `tools/ui-olcum.js aw`: 820 kontrol, 0 hata (10 boyut). Kitin `kabuk-test popout` grubu 112/112 (`qa/kabuk/`).
- Ses çakışma (`ses-cakisma.js`): taban, mystery, mystery-slam, bonus, büyük → **ihlal yok** (`qa/ses/cakisma.json`). Ses dosyaları
  değişmedi (ses denetimi v1.0.0'daki gibi iki paket "sarı", kırmızı yok, `qa/ses/ozet.json`).
- Social: oyunun kendi 83 metni ve ekran taraması temiz. Para: bakiye/bahis 2 ondalık kesik, kazanç tam (`checks para`, `tur`).
- Kare hızı (`tools/olcum-fps.js --gpu`, başsız Edge, Ryzen 7 260 / Radeon 780M, makinede başka oturumlar çalışırken): boşta 115,2 fps
  (p95 18,5 ms), büyük kazanç 130,1 fps (p95 16,8 ms, tek bir 194 ms takılma). Son ortam ayarından (zemin dumanı 6 kopya, terazi) önce ölçüldü.
- Engine 51 madde öz denetimi `qa/AI-REVIEW.md`: 40 PASS, 0 FAIL, 0 AT RISK, 2 NEEDS A HUMAN (217 içerik, 253 benzer oyunlar).
  Studio 52 madde `qa/STUDIO-52.md`: 39 doğrulandı, 3 kişi gözü, 0 risk.

## Harcama
Görsel 1,0688 USD (tavan 1,85). Ses ElevenLabs defteri 2.689 / 2.700 kredi (kural 30); eksik dört olay kodla sentezlendi.

## Denenmeyenler
- Gerçek Studio RGS'i (yalnız kitin sahte RGS'i), gerçek telefon, Safari/Firefox.
- Seslerin kulakla dinlenmesi (ses denetimi yalnız ölçü).
- Görünür, gerçek bir tarayıcıda kare hızı (ölçüm başsız Edge'de).
- Mağaza kutucuğu ve kapağı Studio editöründe kurulmadı (`store/`, `store/KAPAK.md`); kapak ızgara testinin anahtarı açılmadı.
