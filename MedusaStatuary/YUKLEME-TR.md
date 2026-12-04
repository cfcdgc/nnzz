# Medusa Statuary — yükleme notu (AsteraWorks, AW31)

> **Durum (4 Aralık 2026, popout ajanı): v0.2.3 hazır, yalnız Front.** Paket `release/v0.2.3/`, kit ui-core **0.3.7** (studio-kit `a770255`,
> çekirdek 0.3.7 = `52026d9`). Studio'da Front'un yeni sürümü olarak yüklenir; Math v0.2.2 / v0.2.1 ile bayt bayt aynı (= Studio Math v2), yüklenmez.
>
> **v0.2.3 (yalnız Popout S/L düzeltmesi):** Engine Support aynı gece BG30 Octopus'a "The game does not function correctly in Popout S/L mode"
> açtı; bizim ölçümümüzde Medusa'da da kısa yatay pencerede panel taşması vardı. Kit 0.3.7: sığmayan panel önce açıklama/oynaklık satırını gizler
> (`data-fit=3`), son çare gövdeyi kaydırır (`data-fit=4`); büyük ekranda değişen yok. Ön yüzde değişen 5 dosya: `ui/arayuz.js`, `ui/arayuz.css`
> (0.3.7) ve `sahne/kukla.js`, `sahne/efekt.js`, `rgs/money.js` (içerik aynı, yalnız satır sonu CRLF → LF; `kit-kur --tam` git'ten alınan kiti
> kopyaladı). Matematik, sanat, oynanış, sahne kodu değişmedi.
> Testler (4 Ara): `checks.js` 116/116 (sosyal tarama temiz) · `ui-olcum aw` 820/0 · kit `kabuk-test popout --gorunum aw` 112/112 ·
> yeni `tools/popout.js` (gerçek oyun, gerçek fare tıklaması) 112/112: 400×225, 640×360, 320×180, 480×270, 560×315, 800×450, 225×400, 360×640'ta
> alım menüsü, ikinci sıradaki BUY → onay, ayarlar, kurallar; 640×360 ve 400×225'te yükleme, spin, alım (Stone Garden), tabandan bonus, replay.
> Kanıt `qa/popout-5aralik.jpg`.
>
> **Önceki durum (3 Aralık 2026): v0.2.2 = Math v2 · Front v3** (Studio'daki gerçek numara; bu satır eskiden "Front v4" diyordu). Kit ui-core 0.3.6.
>
> **v0.2.2 (yalnız ön yüz, 3. tur denetim):** Unveiled girişinde kaideler zemine oturur (masaüstü: levhanın mermer zemininde,
> ölçülü; telefon: levhanın kendi mermer kenarından iki basamaklı teras), bütün girişlerde kaide altında temas gölgesi, masaüstü
> Glare'de RESPINS sayacı heykel başlarından ayrı. Matematik v0.2.1 / v0.2.0 ile bayt bayt aynı.
> Yüklemeyi koordinatör yapar; onaya gönderilmez (kural: önce sahip Studio'da kendisi oynar, karar onun).
>
> **Matematik:** v0.2.0 ve v0.2.1 ile bayt bayt aynı (13 dosya SHA aynı). Studio'daki v0.1.0'a göre yalnız Mystery değişti
> (`books_mystery.jsonl.zst`, `lookUpTable_mystery_0.csv`); diğer beş mod ve `index.json` aynı. v0.2.0 hiç yüklenmediyse Math da yüklenmeli.
>
> **v0.2.1'de ne değişti (yalnız ön yüz):** kit 0.3.4 → 0.3.6 (telefonda TAP TO CONTINUE hapı, boyalı son tutar aralığı);
> 2. tur denetimin iki kırmızısı: Medusa'nın kuyruk ucu artık kendi kuyruk boyasından (dikiş yok; telefon oyunu, giriş ve toplam
> sahneleri), telefonda 4+ heykel tek zikzak sırada ve her kaide zeminde, Medusa heykellerin üstünde biter; Garden toplam girişindeki
> koyu leke (tutar gölgesi tutarla gelir). Ayrıntı `SEF-NOTLARI.md` "Denetim 2. tur".
>
> **v0.2.0'da ne değişmişti (dürüst özet):** matematikte yalnız Mystery Stare değişti; değişikliği matematik ajanı yaptı (1. ve 2. makarada
> her zaman birer madalyon, boş sonuç = tam 2 madalyon). Diğer beş modun tabloları ve kitapları SHA ile aynı. Ön yüzde: kit 0.3.0 → 0.3.4;
> her bonusun kendi giriş sahnesi ve kendi toplam sahnesi (boyalı ad, Medusa, ışık; tutarı kit yazar); kazanç çizgileri tur sonunda
> ~1 sn'de söner; Mystery karartması ≤ %35; bağımsız görsel denetimin 10 kırmızısı kökten düzeltildi (`SEF-NOTLARI.md`, iki bölüm).
> Toplam sahnesi barla aynı rakamı gösterir (tetik spinin kazancı dahil tur toplamı).

## Oyun
Güneşli Ege heykel bahçesi; tahta, dev mermer kaidenin ön yüzü. Medusa (yılan gövdeli gorgon) kaidenin arkasından yükselir, kuyruğu
tahtayı sarar. Kurallar ve kararlar `TASARIM.md`, ajan kararları `SEF-NOTLARI.md`.
- 6×5 makara, **11 hat** (5 satır + 6 sütun). Her hat en iyi 3–6'lı dizisini öder, WILD yerine geçer.
- Her ödeyen dizinin bir sembolü **taş heykel** olur ve kaidesinde ×2 – ×1000 çarpanı taşır. Eski heykeller ödeyen dizide bir basamak
  çıkar. Yeni heykel geldikçe respin sürer; bitince heykeller ufalanır.
- 3 / 4 / 5–6 BONUS madalyonu → **Stone Garden** / **Gorgon Glare** / **Unveiled** (gizli, satılmaz, en az 300×). Bonuslar
  tut-ve-respin: sayaç 3 (Unveiled 4).
- Modlar (menü sırası): **Hiss** 3× (aç/kapa) · **One Glance** 100× (aç/kapa, bir satır WILD) · **Stone Garden** 100× ·
  **Gorgon Glare** 300× · **Mystery Stare** 300× (aç/kapa). Mystery Stare'de kart yok: sonuç ücretli spindeki BONUS sayısıdır
  (%25 boş / %33 Stone Garden / %34 Gorgon Glare / %8 Unveiled). 2 madalyon görününce kalan sütunlar yavaşlar. Gerilimde yalnız duran
  sütunlar ~%35 kararır.

## Paket
- Komut: `python tools/package-release.py` (önce `--kuru`) → `release/v0.2.3/`. Bütün kapılar yeşil.

| Parça | Dosya | Boyut | Zip |
|---|---:|---:|---:|
| Ön yüz (`frontend/`) | 413 | 10,1 MB | 8,9 MB |
| Matematik (`math/`) | 13 | 298,9 MB | 286,8 MB |
| Mağaza görselleri (`store-art/`) | 11 | 10,3 MB | 10,3 MB |

- Pakete girmeyenler (13 dosya): üretim betikleri (`anim/uret-*.js`), ses denetim sayfaları, kullanılmayan `eyeMask*`, `sahne.json`,
  `KITLER.json`, `ui/SURUM.json`.
- Matematik: `node math/verify.js` → "All checks passed." Kaynak yalnız `math/report.json`.

| Mod | Fiyat | RTP | İsabet | Maks. kazanç | Maks. kazanç sıklığı |
|---|---:|---:|---:|---:|---:|
| base | 1× | %96,22 | 1/2,08 | 10.000× | 1/2.587.224 |
| hiss (Hiss) | 3× | %96,22 | 1/2,08 | 10.000× | 1/368.036 |
| glance (One Glance) | 100× | %96,22 | 1/1 | 10.000× | 1/5.390 |
| garden (Stone Garden) | 100× | %96,22 | 1/1,004 | 10.000× | 1/14.685 |
| glare (Gorgon Glare) | 300× | %96,22 | 1/1,001 | 10.000× | 1/1.261 |
| mystery (Mystery Stare) | 300× | %96,22 | 1/1,168 | 10.000× | 1/2.895 |

## Testler (3 Aralık 2026, kit 0.3.6, son kod)
- `node tools/checks.js` (gerçek sahne, sahte RGS): **116/116 geçti** (kit 0.3.6; bonus toplam sahnesi, tur toplamı = bar, 1./2. makara madalyonu,
  3 sn'de kazanç sönmüş, giriş sahnesi dahil).
- `node tools/ui-olcum.js aw`: **820 ölçüm, 0 hata** (kit 0.3.6). `node tools/kanit.js`: 6/6 geçti, kırmızı bayrak 0.
- Ses: bu turda ses dosyası değişmedi; son `ses-denetim` (2 Ara 06:34) kırmızı 0 (oyun sarı 21, arayüz sarı 7).
- v0.2.2 hedefli kırpım (girişler + toplamlar, iki boy): `orkestra/kanit03/AW31-kirpim-v4/` (21'er kare, LISTE 332 = 332).
- Görsel denetim kareleri (v0.2.1): `orkestra/kanit03/AW31-kirpim-v3/` (1920x990 ve 390x844, 42'şer tam kare, LISTE.md 452 satır = 452 dosya;
  ilk koşu Glare toplamında sayfa yeniden yüklenip düştü, ikinci koşu temiz).
  Büyük kazanç ve bonus toplamın sayım ortası (bar görünür), her bonusun toplam sahnesi (giriş/sayım ortası/duruş) ve MAX WIN dahil.
- Şef kareleri: `orkestra/kanit03/AW31-{maskot,giris-garden,giris-glare,giris-unveiled,hat,mystery}.jpg`. Girişlerin en uç noktaları
  1280×720, 1920×990 ve 390×844'te her karede ölçüldü, taşma yok (`qa/kanit/kanit03*.json`). Mystery'de en koyu sütun %77 (≤ %35 kararma).

## Harcama
- Görsel: defter `art/gen/spend.jsonl` **1,405 $ / 1,85 $ tavan** (bu düzeltme turunda yeni görsel çağrısı yok; kuyruk ucu Medusa'nın
  kendi kuyruk boyasından `art/kuyruk-ucu.py` ile, toplam sahnesi giriş sanatını kullanır).
- Ses (ElevenLabs): bu turda yeni kredi harcanmadı.

## Denenmeyenler (açıkça)
- Gerçek Stake RGS'i ve Studio oynatıcısı; testler yalnız yerel sahte RGS'te koştu.
- Gerçek telefon, Safari ve Firefox; ekran kartlı görünür Chrome'da kare hızı.
- **Sesler kulakla dinlenmedi**; yalnız ölçüldü.
- AI-REVIEW'ün 2 maddesi (217, 253) kişi bakışı ister.
- Görseller yalnız kare şeritlerinden ve ölçümden kontrol edildi; sahibin oyunu kendisinin oynaması (K6) bekleniyor.
