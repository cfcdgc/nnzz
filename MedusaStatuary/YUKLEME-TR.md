# Medusa Statuary — yükleme notu (AsteraWorks, AW31)

> **Durum (2 Aralık 2026, birleştirme ajanı):** oyun uçtan uca çalışıyor, matematik doğrulandı, paket `release/v0.1.0/` hazır.
> **Studio'ya yüklenmedi, onaya gönderilmedi** (kural: önce sahip Studio'da kendisi oynar, karar onun).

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
- Komut: `python tools/package-release.py` → `release/v0.1.0/`. Bütün kapılar yeşil.

| Parça | Dosya | Boyut | Zip |
|---|---:|---:|---:|
| Ön yüz (`frontend/`) | 403 | 9,0 MB | 7,8 MB |
| Matematik (`math/`) | 13 | 299,1 MB | 287,1 MB |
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
| mystery (Mystery Stare) | 300× | %96,22 | 1/1,15 | 10.000× | 1/2.792 |

## Testler (2 Aralık 2026)
- `node tools/checks.js` (gerçek sahne, sahte RGS): **108/108 geçti** (Mystery karartma düzeltmesinden ve son seslerden sonra).
- `node tools/ui-olcum.js aw`: **820 ölçüm, 10 boyut, 0 hata**.
- `node tools/kanit.js`: 6 parçanın 6'sı geçti (klip denetimi, şeritler, maskot, geçiş, hareket, ölçüm); kırmızı bayrak 0.
- Şef kareleri: `orkestra/kanit02/AW31-{maskot,bosta,kazanc,mystery}.jpg` (`node tools/kanit02.js`). Mystery karesi karartma
  düzeltmesinden sonra yeniden çekildi.
- Sosyal mod: `Kabuk.sosyalTara` temiz, "$" yok, kurallar normal sayfayla aynı 6 bölüm.
- `qa/AI-REVIEW.md`: 40 PASS · 0 FAIL · 0 AT RISK · 2 kişi bakışı ister (217 saldırgan içerik, 253 mevcut adlardan ayrılık).
- Ses: `node tools/ses-denetim.js` oyun paketi SARI (kırmızı 0, sarı 21), arayüz paketi SARI (kırmızı 0). Döngülerde hışırtı yok
  (`python tools/hisirti.py`). Sarıların gerekçesi `SEF-NOTLARI.md`'de.
- Yerleşim ve kare hızı: `qa/kanit/yerlesim-fps.md`. Tahta + çerçeve yatayda pencere yüksekliğinin **%79,3**'ü (bara girmez); dikeyde
  genişlik sınırlı (%51,7 / %42,5). Kare hızı boşta 59,3 fps, büyük kazançta 59,4 fps (başsız Edge, yazılım çizimi, Ryzen 7 260).

## Harcama
- Ses (ElevenLabs): defter `tools/ses-harcama.jsonl` **3.625 / 4.000 kredi**.
- Görsel: birleştirme turunda yeni görsel üretilmedi (sanat ajanının defteri `art/gen/spend.jsonl`).

## Denenmeyenler (açıkça)
- Gerçek Stake RGS'i ve Studio oynatıcısı; testler yalnız yerel sahte RGS'te koştu.
- Gerçek telefon, Safari ve Firefox; ekran kartlı görünür Chrome'da kare hızı.
- **Sesler kulakla dinlenmedi**; yalnız ölçüldü.
- AI-REVIEW'ün 2 maddesi (217, 253) kişi bakışı ister.
- Görseller yalnız kare şeritlerinden ve ölçümden kontrol edildi; sahibin oyunu kendisinin oynaması (K6) bekleniyor.
