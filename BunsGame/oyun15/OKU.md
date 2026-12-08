# Şablon oyun — OKU

Bu klasör bir oyun değil, **bütün ortak parçaların birlikte çalıştığının kanıtıdır**: ui-core kabuğu + marka görünümü (AW ya da Buns),
sahne çekirdeği (kits/sahne: Tahta, Kukla, Sembol, Efekt), ortak ses motoru (kits/ses), RGS katmanı (kits/rgs), örnek motor ve
matematik, testler, kanıt ve paketleme. Yeni oyun bunu **kopyalar** ve içini kendi fikriyle doldurur. Görseller, maskot ve sesler
yer tutucudur; kopyalanacak olan **yapı**dır, içerik değil (orkestra/ORTAK.md: ortak şablon yasak).

```
engine.js            kural kaynağı (game/engine.js bayt bayt aynı kopyası)       math/   run.js, verify.js, ayar.json, report.json, validation.json
game/index.html      yükleme sırası (sahne → ses → rgs → motor → oyun → UI)       publish/   Stake'e gidecek matematik (run.js yazar)
game/oyun.js         kabuğa verilen oyun nesnesi + ses bağlantısı               art/gen/   görsel üretimi (gen.mjs, istem/, spend.jsonl)
game/sahne-oyun.js   sahne: arka plan, tahta, maskot, olay oynatıcı, geçiş, kutlama   qa/   test ve kanıt çıktıları
game/assets/         semboller/*.json, maskot.json, ses/manifest.json, (art/)    tools/  aşağıdaki araçlar
game/ui, sahne, ses, rgs   kitlerin kopyaları (elle değiştirilmez: kit-kur)      TASARIM.md   kararlar iskeleti
```

Port: `tools/ayar.json` `port` = P (şablon 8680). Sahte RGS + oyun P, `serve.js` P+1, `checks` P+2, `ui-olcum` P+3, `kanit` P+4 ve P+5.
Oyununun kendi aralığını yaz (ORTAK.md tablosu). Bütün tarayıcı işleri `kits/tools/cdp.js` sırasından geçer; profil `qa/tmp-<pid>`'e gider ve silinir.

## Komutlar
| Ne | Komut | Çıktı |
|---|---|---|
| Kitleri kur / tazele | `node tools/kit-kur.js [aw\|buns] [--ikinci buns\|yok]` | `game/ui/`, `game/sahne/`, `game/ses/`, `game/rgs/`, `SURUM.json`, `KITLER.json` |
| Matematik | `node <kök>/orkestra/sira.js <ad>-math -- node math/run.js` sonra `... node math/verify.js` | `publish/`, `math/report.json`, `math/validation.json`, `game/demo-pack.js` |
| Oyunu aç | `node tools/mock-rgs.js` (yazdığı adres; `&marka=buns` yalnızca şablonda) | — |
| Davranış testleri | `node tools/checks.js [grup ...]` (hızlı mod; tam koşu paketten önce; `kurallar` grubu kurallar sayfasının her resmini yükletir) | `qa/checks/checks.json`, `ozet.txt`, `sunulan.json` |
| UI ölçümü | `node tools/ui-olcum.js [aw\|buns]` (10 boyut, her durum) | `qa/ui-olcum/<marka>/ozet.txt` |
| Kanıt | `node tools/kanit.js [denetim serit maskot gecis hareket olcum]` | `qa/kanit/` (+ `serit.jpg`, `maskot.jpg`, `gecis.jpg`) |
| Ses denetimi | `node tools/ses-denetim.js` | `qa/ses/` |
| Paket | `python tools/package-release.py [--kuru]` | `release/v<sürüm>/` (kırmızı kapıda hiçbir şey yazılmaz) |
| Artıklar | `node tools/temizle.js [--kapat]` | biten koşuların `qa/tmp-*` klasörleri, makine raporu |

**Mystery kartı kitin** (ui-core 0.2.3: rulet ışığı, iniş, sesler; `kits/ui-core/API.md` §3). Oyun yalnızca `oyun.mystery.sonuclar`'ı verir
(`id`, `pay`, `gorsel`, boş sonuç için `bos: true`; en üst sonucu `ust: true` ile işaretleyebilir) ve hook'u `hooks.mystery({ picked })` ile çağırır; kart, ışık ve sesi kendisi yazmaz.

Şablonun ölçülen durumu (26 Kasım 2026): `qa/checks/ozet.txt`, `qa/ui-olcum/{aw,buns}/ozet.txt`, `qa/kanit/kanit.json`; birleştirmede
modüllerde yapılan düzeltmeler `BIRLESTIRME-NOTLARI.md`. Kanıt sayfası: `<kök>/orkestra/kanit/sablon-iki-kit.jpg`.

## A. Mevcut oyuna şablonu takmak (motoru ve matematiği hazır bir oyun)
Oyunun klasörü teknik-hat.md düzeninde olmalı (`engine.js` kökte, `game/engine.js` kopyası, `math/`, `publish/`).
1. Şablonun `tools/` klasörünü oyuna kopyala; `tools/ayar.json`'u yaz (`ad`, `slug`, `surum`, `marka`, `port`; `ikinciMarka` **yok**).
2. `node tools/kit-kur.js <marka>`: `game/ui/`, `game/sahne/`, `game/ses/`, `game/rgs/` kurulur. Oyunun eski bar/menü/kart kodu silinir
   (kabuk hepsini yapar); eski sahnesi `game/sahne-oyun.js`'e taşınır.
3. `game/index.html`'i şablonunkinden kur: aynı yükleme sırası, `marka` seçen kısım silinir (`UI = 'ui/'`).
4. `game/oyun.js`: şablonunkini kopyala, içerik alanlarını oyununkilerle değiştir (modlar, kurallar, paneller, bonuslar, `MARKA`,
   `SLUG`). `playRound` aynı kalır: kitabı `SahneOyun.oynat`'a verir.
   ui-core 0.4.0: `giris` (canlı giriş: bulanık arka plan = oyunun kendi sahnesinden bir kare, 1 özellik kartı + kitin `bonuslar` ve `maks`
   kartları; özellik kartına hareketli `katmanlar` ya da `kare` şeridi) ve modlarda isteğe bağlı `etiket` ('1 SPIN', 'HOLD & WIN'),
   `amblemKatman` / `amblemKare` (alım menüsünde hareketli amblem). Şablondaki örneği oyunun sanatıyla doldur; şema ui-core `API.md` v0.4.0.
5. `game/sahne-oyun.js`: oyunun olaylarını `OLAY` tablosuna yaz (bir olay = bir işleyici; kabuk kancaları `hooks.*` — ui-core API.md §3).
   Örnek işleyiciler: `reveal`, `win`, `trigger`, `fsTrigger`, `fsSpin`, `addSpins`, `wincap`, `fsEnd`, `finalWin` (hat ailesi),
   `tumble`, `multiplier` (düşme/küme ailesi).
6. `game/demo-pack.js`'i `math/run.js` yazmalı (`window.OYUN_PAKET = { modes: { <mod>: [id...] }, report }`); yoksa run.js'e ekle
   (şablonun `math/run.js` sonu).
7. `tools/checks.js`'teki `ID` aramalarını oyunun olay adlarına göre düzelt, grupları koş; sonra B'nin 8–10. adımları.

## B. Yeni oyun 10 adımda
| # | Adım | Dosya(lar) | Bitti sayılır |
|---|---|---|---|
| 1 | **Kopyala.** `sablon-oyun/` → oyunun klasörü (`publish/`, `release/`, `qa/` hariç). `tools/ayar.json`: ad, slug, sürüm, marka, port; `ikinciMarka`'yı sil. `TASARIM.md`'ye fikir cümlesini ve ilk kararları yaz | `tools/ayar.json`, `TASARIM.md` | ayar.json tek marka |
| 2 | **Kit-kur.** `node tools/kit-kur.js <marka> --ikinci yok` (ikinci marka klasörü silinir). `game/oyun.js` `MARKA`, `SLUG`, `AD` | `game/ui/`, `game/sahne/`, `game/ses/`, `game/rgs/`, `game/oyun.js` | `node tools/checks.js kurulum` yeşil |
| 3 | **Motoru yaz.** Şablon motoru 5×4 hat örneğidir; kendi mekanik aileni aynı biçimde yaz (T bloğu, katmanlı kimlikler, olaylar, `finalWin` son olay). `math/ayar.json` RTP bandı, simülasyon sayıları, risk sınırları. Ağır koşu `orkestra/sira.js` ile | `engine.js` (+ `game/engine.js` kopyası), `math/run.js`, `math/verify.js`, `math/ayar.json` | `math/verify.log` "All checks passed.", `report.json` checks hepsi true |
| 4 | **Semboller ve klipler.** Her sembol bir tanım: parçalar (boyanmış doku ya da `ph` yer tutucu), `land / idle / win / anticipate` klipleri (sözleşme: `kits/sahne/SOZLESME.md` hareket kuralları, `API-kukla.md`). Dokular `art/gen` → `game/assets/art/`, `sahne-oyun.js` `S.doku.yukle` listesine | `game/assets/semboller/<ID>.json`, `art/gen/`, `game/assets/art/` | `node tools/kanit.js denetim serit` yeşil, şeritlere bakıldı |
| 5 | **Maskot.** Kesme parça kukla, tahtayla bütünleşik (üstünde/arkasında/içinde); durumlar `idle spin anticipate react_small react_big sad bonus`; uzuv kostüm kenarının altına, yüzün üstüne gelmez | `game/assets/maskot.json`, `sahne-oyun.js` `maskotKur` | `node tools/kanit.js maskot` → `qa/kanit/maskot.jpg` tam boy bakıldı |
| 6 | **Sahne.** Arka plan katmanları (paralaks, sis, ışık, yaşam), tahta geometrisi, olay işleyicileri, bonus geçişi, büyük kazanç kutlaması, `yerlestir` (kabuğun serbest alanına sığdır) | `game/sahne-oyun.js` | `node tools/kanit.js gecis hareket` (4 sn durağan blok `qa/kanit/hareket.txt`) |
| 7 | **Ses.** `kits/ses` hattıyla oyunun paketi (sık olaya ≥3 çekim); manifestteki yer tutucu `alias` satırları silinir; marka arayüz paketi kitten gelir, değiştirilmez. Harcama `tools/ses-harcama.jsonl` | `game/assets/ses/manifest.json` + dosyalar | `node tools/ses-denetim.js` kırmızı yok |
| 8 | **Testler.** `tools/checks.js` `ID` aramaları ve gruplar oyunun kurallarına göre (rastgele spin döngüsü yok: motorla kimlik bul). UI: `node tools/ui-olcum.js` | `tools/checks.js` | tam koşu 0 FAIL; ui-olcum 10 boyut 0 hata |
| 9 | **Kanıt.** `node tools/kanit.js` (hepsi) + K5/K6 kontrol listesi (`3yildiz-oyun-kitabi.md`); tek kontrol sayfası `orkestra/sheet.py` ile, bir kez bakılır | `qa/kanit/`, `qa/kanit/olcum.md` | `qa/kanit/kanit.json` hepsi `gecti` |
| 10 | **Paket.** `python tools/package-release.py --kuru` (kapılar + gidecek/kalan liste), sonra `--kuru`'suz. Kırmızı kapıda paket yok; kullanılmayan dosya pakete girmez (`qa/checks/sunulan.json` + onların adını verdiği dosyalar) | `tools/package-release.py`, `release/v<sürüm>/` | `manifest.json` + üç zip; `unused` listesi okundu |

Paket kapıları (hepsi yeşil olmalı): şablonun kendisi değil · tek marka · matematik doğrulandı ve motor/publish sonra değişmedi ·
tam `checks` (gerçek sahne, ≥60 kontrol, 0 FAIL, oyundan yeni) · ui-olcum 10 boyut yeşil ve `game/ui` o kopya · kanıt paketi yeşil ve
sahne dosyalarından yeni · ses paketleri ölçülmüş, kırmızı yok, oyunun paketi yer tutucu değil · `index.html` eksik ya da dış kaynak yüklemiyor.
Şablonda kapıların çalıştığını görmek için: `python tools/package-release.py --sablon-dene` (üç "gerçek oyun" kapısını atlar, hiçbir şey yazmaz).

**tools/ayar.json isteğe bağlı anahtarları (26 Kas, kit-son):**
- `"pakete": ["assets/sym", "assets/ui"]` — `game/` altında **bütünüyle** pakete giren klasörler. Kodun adını birleştirerek kurduğu
  görseller (`'assets/sym/' + id + '.webp'`: kurallar ödeme tablosu, bonus kartları) tam koşuda yüklenmezse `unused` sayılıp düşerdi
  (BG6, BG7, AW18: yayında kırık resim). `checks kurallar` grubu da kuralları açıp her bölüme gider ve her resmin yüklendiğini denetler.
- `"tanimlar": ["game/sahne/tanim/*.json"]` — kanıt paketinin kendisinden yeni olması gereken anim tanımları (ek glob). Her zaman
  aranır: `game/anim/**`, `game/assets/anim/**`, `game/assets/semboller/*.json`, `game/assets/maskot.json`.
- `"magaza": "store"` — mağaza görselleri klasörü; verilmezse `store-art/` ya da `store/` (hangisi varsa).
- `"paketAdi": "BUNS_PACK"` — `game/demo-pack.js`'in yazdığı genel adın adı (varsayılan `OYUN_PAKET`; sahte RGS bu paketten çeker).
- Sürüm klasörüne notlar kendi adıyla kopyalanır: `checks-ozet.txt`, `ui-olcum-ozet.txt`, `ses-ozet.json` (eskiden iki `ozet.txt` birbirini eziyordu).
  `--kuru` bütün `unused` listesini basar.

## Bilinen sınırlar
- Örnek motor tek mekanik ailesi (hat). `tumble` ve `multiplier` işleyicileri uydurma bir kitapla denenir (`checks ornek`); yol, küme,
  bulmaca aileleri kendi olaylarını yazar.
- Şablonda `?marka=aw|buns` iki kiti aynı oyunda gösterir; gerçek oyunda tek marka vardır (paket kapısı ikinci marka klasöründe durur).
- Kanıttaki "olcum" ve "hareket" sayıları yer tutucu sanatla ölçüldü: biçimi gösterir, kaliteyi değil.
