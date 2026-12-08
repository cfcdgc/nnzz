# Banshee Keening — yükleme notu (AW42, AsteraWorks)

> **Durum (4 Aralık 2026):** oyun uçtan uca oynanıyor, matematik doğrulandı, paket `release/v1.0.0/`.
> **4 Ara onaya gönderildi:** Studio `astera-works/banshee-keening`, Math v1 + Front v1 (= `release/v1.0.0`), Only on Stake, %10 Profit Share.
> Kapak gradyanı `#1b7f8f` (`#0F3B4C` Studio'nun "koyu renk kullanma" uyarısına takıldı). Kod `oyunlar/2aralik` dalına commit edildi.

## Oyun
Fırtınalı İrlanda kayalığında yıkık bir şapelin sivri kemerli vitray penceresi. Banshee kemerin sağında süzülür, çığlığı bir sütunu
boydan boya kaplayan wild olur; her yeniden dönüşte bir sütun sola yürür ve çarpanı büyür. Kemerin tepesindeki gül pencere bonusun
çarpanıdır ve pencereden çıkan her banshee'nin çarpanını içine çeker.
- 6 makara, 5-6-6-6-6-5 hücre, **32.400 yol** (The Last Keen'de 6-7-7-7-7-6, 86.436 yol). Soldan bitişik 3+ makara öder.
- **Banshee (Wild)** 2–6. makaraya iner, makarayı kaplar, ×2 başlar; yoldaki banshee çarpanları toplanır.
- **The Keen:** her spinden sonra banshee bir makara sola yürür, çarpanı +1 (en çok ×20); tabanda banshee pencerede durdukça diğer
  makaralar yeniden döner, son banshee 1. makaradan çıkınca tur biter.
- **Gül pencere** (bedava spin ve One Scream): her kazancı çarpar, hiç düşmez; çıkan banshee çarpanını ekler, yeniden tetik ×2 (Last Keen ×3), en çok ×1.000.
- Bonuslar: 3/4/5 BONUS → **Wake** / **Storm of Wails** / **The Last Keen** (satılmaz; en az 300× öder, altında kalırsa ek spin).
- **One Scream** (100×, aç/kapa): tek tur, iki banshee birlikte iner, gül ×2…×100'e sıçrar.
- **Mystery Omen** (300×, aç/kapa) kartsız: sonuç yalnız satın alma spininde düşen BONUS sayısıdır (1–2. makarada BONUS, kalanlar yavaş
  durur; ortada kazanç levhası yok). Paylar tam %25 bonus yok · %33 Wake · %34 Storm of Wails · %8 The Last Keen (kurallarda yazılı);
  en üst sonuç (Last Keen) fiyatın altında hiç ödemez (en az 300,01×).
- Mod adları oyunda, replay kartında ve `publish/index.json`'da aynı: base "Base game" · omen "Omen" (ante 3×) · scream "One Scream" ·
  wake "Wake" · storm "Storm of Wails" · mystery "Mystery Omen"; gizli The Last Keen.

## Matematik
`node math/verify.js` → "All checks passed." (`math/validation.json`). Sayılar yalnız `math/report.json`'dan.

| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Maks. kazanç sıklığı |
|---|---:|---:|---:|---:|---:|
| base (Base game) | 1× | %96,22 | 1/2,26 | 25.000× | 1/3.273.264 |
| omen (Omen) | 3× | %96,22 | 1/2,22 | 25.000× | 1/1.124.875 |
| scream (One Scream) | 100× | %96,22 | 1/1 | 25.000× | 1/27.539 |
| wake (Wake) | 100× | %96,22 | 1/1 | 25.000× | 1/7.981.406 |
| storm (Storm of Wails) | 300× | %96,22 | 1/1 | 25.000× | 1/3.523.247 |
| mystery (Mystery Omen) | 300× | %96,22 | 1/1,17 | 25.000× | 1/4.106 |

- Ana oyunda Wake 1/450, Storm 1/7.007, Last Keen 1/10.040; Omen'de 1/65, 1/908, 1/3.413.
- Risk (yerel hesap; Studio formülü yayınlanmadı): P(≥5.000×) Mystery %0,47, One Scream %0,11 (sıkı %1 içinde); %1 CVaR maliyet
  cinsinden en çok 78 (Omen); ETL>40× maliyet en çok 0,66 (Omen).

## Paket
`python tools/package-release.py` → `release/v1.0.0/`: ön yüz 346 dosya, 9,2 MB (`frontend/` + `BansheeKeening-v1.0.0-frontend.zip`),
matematik 13 dosya, 298,2 MB (`math/`: index.json, 6 tablo, 6 kitap + zip), mağaza görselleri 9 dosya (`store-art/` + zip), bu not, `TASARIM.md`, `math/report.json`, `math/validation.json`, `math/verify.log`. Kullanılmadığı için dışarıda kalan 8 dosya:
kit künyesi (`KITLER.json`, `ui/SURUM.json`), ses denetim sayfaları (`assets/ses/denetim/`), çerçeveye dönüşen eski `board/arch.webp`,
mağaza için `logo_512.webp`. Kit: ui-core 0.4.0 + aw görünümü 3.3.0 (bahis barı değiştirilmedi).

## Testler (4 Aralık 2026, başsız Edge, sahte RGS, sessiz)
- Davranış testleri `node tools/checks.js`: **175/175 geçti** (`qa/checks/checks.json`; RGS, bahis, alım onayları, Mystery, replay, para, sosyal, kurallar).
- Arayüz ölçümü (`qa/ui-olcum/aw/ozet.txt`): 10 boyutta 820 denetim, 0 hata. Kabuk testi popout: 112/112 (`qa/kabuk/sonuc-aw-popout.json`).
- Kanıt paketi `qa/kanit/kanit.json`: 6/6 (denetim, şerit, maskot, geçiş, hareket, ölçüm). Boşta hiç kıpırdamayan blok (bar dışı) **%10,8** (sınır %12).
- Kare hızı (başsız Edge, ekran kartı): boşta 126,8, büyük kazançta 102,1 kare/sn; yazılım çizimiyle 56,2 / 50,6.
- Tahta + çerçeve yüksekliği 1280×720'de **%82,6**; telefon dikeyde %47 (390×844'te %39,4). Bahis barı alanı boş.
- Maskot eklem denetimi (`qa/eklem/`): kırmızı 0, sarı 3. Maskot tam boyda bakıldı: çene altı çentiği, kesik saç ve düz şal kenarı düzeltildi.
- Ses: ses-denetim kırmızı 0 (oyun sarı 11, arayüz sarı 7); ses-cakisma 5 senaryoda (taban, mystery, mystery-slam, bonus, büyük) ihlal 0.
- Engine AI review öz denetimi `qa/AI-REVIEW.md`: 0 FAIL, 0 AT RISK, 2 kişi bakışı (217, 253). 52 madde `qa/STUDIO-52.md`.
- Şef tabakası: `qa/SEF-TABAKA.jpg`. Matematik motoru bu aşamada değişmedi; `math/verify.log` "All checks passed.".

## Studio'da yapılacaklar (sahip)
1. Matematik zip'i ve ön yüz zip'ini yükle; risk sekmesini ve şablonu kontrol et.
2. Play Game ile her moddan bir tur (özellikle Mystery Omen ve One Scream), 400×225 ve telefon görünümü.
3. Medya editöründe 3:4 ve 16:9 için `store/bg-*.png` + `store/fg-*.png` katmanları, gradyan `#1b7f8f` (yüklemede kullanılan; `store/KAPAK.md`'deki `#0F3B4C` Studio uyarısına takıldı).
4. Onaya gönderildi (4 Ara); sonuç bekleniyor.

## Denenmeyenler
Gerçek Studio RGS'i, gerçek telefon, Safari/Firefox, seslerin kulakla dinlenmesi, görünür pencerede gerçek Chrome'da kare hızı.
