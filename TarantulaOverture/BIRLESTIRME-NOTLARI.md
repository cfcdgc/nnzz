# Birleştirme notları — şablon oyun (26 Kasım 2026)

Şablon bütün ortak parçaları (kits/sahne, kits/ses, kits/rgs, kits/ui-core + iki marka kiti) tek oyunda birlikte çalıştırır. Birleştirirken
bulunan hatalar ilgili modülde **küçük ve yerinde** düzeltildi; her biri aşağıda. İş iki turda yapıldı: önceki ajan 26 Kasım 01:10'da
kullanım sınırıyla kesildi (rapor yazamadı; yaptıkları dosya tarihlerinden ve oturum kaydından çıkarıldı), bu tur kalanını bitirdi.
`asteraworks-ui/v3` ve `bunsgame-ui/v3` klasörlerine **yazılmadı** (o sırada başka iki ajan düzeltiyordu); gereken her şey ui-core'da.

## Modüllerde yapılan düzeltmeler

| Modül / dosya | Ne değişti | Neden | Tur | Doğrulama |
|---|---|---|---|---|
| `kits/tools/kit-kur.js` | Yeniden yazıldı: marka görünümleri `<kit>/v3/` (`SKINS`), markanın arayüz ses paketi `game/ui/ses/`'e, `--tam` ile `game/sahne/`, `game/ses/ses.js`, `game/rgs/` bayt bayt (karmalar `game/KITLER.json`), `--hedef ui-buns` (ikinci marka klasörü), `ikon/ tools/ qa/ art/ demo* README.md` kopyalanmaz | istek (ui-core/istekler.md, iki kit ajanı): kit-kur `gorunum/` arıyordu; oyunun her ortak parçası tek komutla ve denetlenebilir kurulmalı | önceki ajan | `checks kurulum`: game/ui, sahne, ses, rgs kitle bayt bayt aynı |
| `kits/ui-core/demo.html` | `YOL.aw/buns` → `../asteraworks-ui/v3/`, `../bunsgame-ui/v3/` | aynı istek | önceki ajan | ui-olcum aw/buns demo sayfasından yükleniyor |
| `kits/ui-core/demo.html` | `?duzen=orta` test anahtarı (görünüm nesnesine bar düzeni verir) | çekirdek düzen varyantını her görünümde ölçebilmek | bu tur | `ui-olcum --duzen orta` |
| `kits/sahne/tahta.js` | Klipli aktörde `idle` döngüsü (iniş bitince, `koy()` sonrası, kazanç temizliğinden sonra; rastgele faz) ve beklentide parlak kalan sembollerde `anticipate` döngüsü; spin bitince `idle`'a döner. Kuşak sayacı `cGen` eski bir `land` sözünün yeni klibi ezmesini önler. `cfg.bosta: false` kapatır | istek (sahne/istekler.md, F1b): `idle` ve `anticipate` yuvalarını çalan yoktu | önceki ajan | `kanit/tahta-test.js` 45/45; `checks acilis` "her sembol idle döngüsünde" (20/20) |
| `kits/sahne/kanit/kukla-tahta-deneme.html` | Tahtaya `bosta: false` | sayfa tur sonunda "uyanık aktör 0" bekliyor; idle döngüsü açıkken bu ölçü anlamsız | önceki ajan | sayfa denemesi |
| `kits/sahne/API-cekirdek-tahta.md` | `bosta` seçeneği ve boşta/gerilim davranışı yazıldı | belge | bu tur | — |
| `kits/ui-core/tools/ui-olcum.js` | Her durumdan önce pencere boyutu denetlenir, sapmışsa yeniden verilir; ölçülen boyut başka çıkarsa durum bir kez yeniden ölçülür | istek (iki kit ajanı): tek koşuda bazı boyutlar önceki boyutta ölçülüyordu | önceki ajan | bu turda iki marka × 10 boyut tek koşuda (aşağıda) |
| `kits/ui-core/tools/ui-olcum.js` | `--duzen orta` seçeneği (demo sayfasına geçirilir) | çekirdek varyantın ölçümü | bu tur | `qa/ui-olcum/duz-orta/ozet.txt` |
| `kits/ui-core/tools/mock-rgs.js` | `baslat({ kimlik(mode) })`: tur kimliği oyunun demo paketinden çekilir (yayınlanan dağılım; katmanlı kimlikler tutar) | rastgele 101..100000 kimliği katmanlı motorda bonusu hiç göstermiyordu | önceki ajan | `checks` bonus/alım grupları |
| `kits/ui-core/tools/mock-rgs.js` | `sunulan` kümesi: sunulan her statik dosyanın yolu | paketleme betiği yalnızca oyunun yüklediğini paketlesin (kullanılmayan varlık pakete girmez) | bu tur | `qa/checks/sunulan.json`, `package-release.py --sablon-dene` |
| `kits/ui-core/arayuz.js` + `arayuz.css` | **Bar düzen varyantı `duzen: 'orta'`** (görünüm alanı; kökte `ui--orta`): yatay/kısa/mini düzende BUY · para levhası · otomatik · SPIN · turbo · bahis levhası (`bar-aux` `display: contents`, `order`); dikeyde alt sıra BUY · otomatik/turbo · SPIN · bahis levhası (`grid-template-areas`). Bilinmeyen değer sözleşme ihlali olarak raporlanır | istek (Buns v3 görünümü + şefin marka kararı "spin ortada"): sözleşme §7.4 görünümün `order`/`display` değiştirmesini yasaklıyor | bu tur | `ui-olcum --gorunum duz --duzen orta` 10 boyut 820/820; `--gorunum buns --duzen orta` (aşağıda) |
| `kits/ui-core/SKIN-SOZLESMESI.md` | §1 tablosuna `duzen` alanı | belge | bu tur | — |
| `kits/ui-core/istekler.md`, `kits/sahne/istekler.md` | Yapılanların durum hücreleri güncellendi | — | bu tur | — |

**Buns görünüm ajanına not (dosyasına dokunulmadı):** `bunsgame-ui/v3/skin.js` görünüm nesnesine `duzen: 'orta'` eklenince `skin.css`
"LAYOUT" bloğundaki `display: contents`, `order` ve dikey `grid-template-areas` satırları silinebilir; düğme boyu (`--b-aux`) ve kenar
boşluğu ayarları görünümde kalır. İkisi birlikteyken çakışma yok (aynı değerler).

## Şablonun kendi dosyalarında bulunan ve düzeltilen hatalar (bu tur)
- `game/sahne-oyun.js`: `Object.assign(SO, { get tahta() {...} })` getter'ı değil o anki değeri (null) kopyalıyordu; `SahneOyun.tahta`,
  `.maskot` hep null'dı (dört check grubu düşüyordu). `Object.defineProperties` ile canlı getter.
- `tools/checks.js` `buyuk`: hızlı modda (`hizli=1`) kabuğun kart beklemesi 0 ms, kart aynı karede açılıp kapanıyordu; bu grup `hizli=0` ile.
- `tools/kanit.js` `olcum`: `spawnSync` sahte RGS'in de yaşadığı süreci kilitliyordu (sayfa hiç yüklenmedi); eşzamansız `spawn`.
  Windows'ta Python çıktısı cp1252 ile ★ basamıyordu: alt süreçlere `PYTHONIOENCODING=utf-8`.

## Açık kalanlar (yapılmadı)
- AW istekleri: ~~geniş barda menü + ses yan yana~~ (yapıldı, aşağıda), bahis seviyesi göstergesi yuvası (`bar-bet-level`), `∞` ikonu, `basliklar.fs/bonus` yuvası,
  açılış sesinin damga anına eşlenmesi. Görünüm sözleşmesine yeni öğe/alan gerektiriyor; iki kit ajanı çalışırken iskelete dokunulmadı.
- `orkestra/istekler-kit.md` dosyası diskte yok (görevde adı geçiyor); okunacak istek bulunamadı.

## Kit-ui son tur (26 Kasım, kit-ui ajanı)
| Modül / dosya | Ne değişti | Neden | Doğrulama |
|---|---|---|---|
| `kits/ui-core/arayuz.js` + `arayuz.css` (0.2.1) | Düzen varyantı `'yan'` (`.ui--yan`: geniş barda menü + ses yan yana); `duzen` tek ad ya da liste | AW isteği (ui-core/istekler.md), AW skin.css'teki LAYOUT yaması kalktı | AW `ui-olcum` 10 boyut 820/820 |
| `kits/asteraworks-ui/v3` (3.2.0) | `duzen: 'yan'`; spin okunun halkası diskin %67,5'i, çentikli halka kaldırıldı; otomatik/turbo 36 px yuvarlak rozet; sesler `../ses/` | şefin kıyas notu | `ince-olcum` hepsi tuttu, `ui-olcum` 820/820 |
| `kits/bunsgame-ui/v3` (3.2.0) | `duzen: 'orta'`, LAYOUT yaması silindi; dikeyde spin büyük (390'da 111 px); kurallar kartı yazısı ×1,14, seyrek; sesler `../ses/` | Buns görünüm ajanına not (yukarıda) + şefin notu | `olcum.js` 10 boyut 820/820 + ek-olcum 0 hata |
| `kits/tools/kit-kur.js` | Görünüm klasöründeki `ses/` hiç kopyalanmaz; UI sesleri yalnızca `game/ui/ses/` | `game/ui/gorunum/ses/` altında ikinci kopya kalıyordu (AW 35, Buns 36 mp3 + manifest) | `checks kurulum` yeni denetim "UI sounds in one place" |
| `tools/kit-kur.js` (köprü), `tools/checks.js` `kurulum` | Köprü kurulumdan sonra `game/ui*/gorunum/ses` görürse durur; `kurulum` bunu ve görünümün adını verdiği her ses dosyasının `game/ui/ses`'te olduğunu denetler | aynı | `checks kurulum` 11/11 |
