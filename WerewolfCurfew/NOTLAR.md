# Werewolf Curfew — çalışma notları (birleştirme ajanı, 2 Aralık 2026)

Kod AW27 · portlar 8820–8829 (sahte RGS 8820, serve 8821, checks 8822, ui-olcum 8823, kanıt 8824/8825, fps 8826).

## Dosyalar
| Dosya | Ne |
|---|---|
| `game/oyun.js` | Oyun nesnesi: modlar (ad/fiyat/RTP `math/report.json`'dan), bonuslar, paneller, kurallar (normal + social aynı bölümler: `Object.assign(kurallar(false), { social: kurallar(true) })`), ödeme tablosu 3/4/5/6'lı, hat resimleri SVG (`hatResmi`, 40 ve 50 hat), ses köprüsü |
| `game/sahne-oyun.js` | Sahne: arka plan (bulut, ışık huzmesi, sallanan han tabelası, fener, sis, yarasa), kapı grubu (kalaslar, tahta, ay penceresi, çerçeve, kurt adam), olay oynatıcı `oynat` (`math/OLAYLAR.md` sırası), atlama/slam, bonus geçişleri, kutlama |
| `game/anim/uret-semboller.js` | 12 sembol tanımı → `game/assets/semboller/*.json` (land / idle / win / anticipate); parça dokuları `assets/art/sym/c/` |
| `game/anim/uret-maskot.js` | Kurt adam kuklası → `game/assets/maskot.json` (17 parça, 13 klip); `--montaj <dosya>` PIL önizlemesi için düz rig |
| `tools/checks.js` | Davranış testleri (Mimic'in testleri bu oyunun kurallarıyla; gruplar başlıkta) |
| `tools/kanit02.js` | Şef kanıtları `orkestra/kanit02/AW27-*.jpg` + maskot hareket ölçümü `qa/kanit/maskot-hareket.json` |
| `tools/kanit.js`, `tools/olcum-fps.js`, `tools/ui-olcum.js` | Klip denetimi/şeritler/boşta hareket haritası; fps ve yerleşim ölçümü; kit UI ölçümü |
| `tools/bak.js` | Hızlı bakış: oyunu el saatiyle açar, kare alır |

## Maskot montajı (şefin zorunlu düzeltmesi)
- Eski hâl: baş kırık köşenin sağında gökyüzünde asılı, boyun/omuz yok, kol ile baş arası boşluk; `shoulders.webp` tek omuzdu.
- Yeni gövde görseli üretildi (`art/gen/raw/m3_govde.png`, istem `art/gen/istem/m3_govde.txt`, 0,059 $): omuzlar, göğüs yelesi, yırtık
  ekose gömlek, sarkan sol kol, düz kesik alt kenar → `game/assets/art/maskot/torso.webp` (tasarım 470×522).
- Kukla: `torso` (z 0, çerçevenin arkasında; pivot kalçada, eğilince baş tahtaya 44+ px gelir) → `head` ve `mane` gövdenin çocuğu
  (baş gövdeye bağlı, boyun yeleyle örtülü). Kıymıklar (`splA/B/C`, z 9.5–9.7) yelenin ve boynun önünde, kırık direk kenarından dışarı;
  `rim` (delik halkası, z 14) kolun ve elin önünde. Gövdenin alt ucu barın altında kalır; barın altındaki koyu zemin bandı (`onZemin`) örter.
- Hareket (koordinatör notu): boşta gövde nefesi (boyun noktası y aralığı ölçülür), kulak seğirmesi, kol ve el salınımı; tepkilerde
  öngerilim → eylem → oturma, tahtaya doğru pençe/uluma. Ölçüm `node tools/kanit02.js olc` → `qa/kanit/maskot-hareket.json`.

## Kararlar (karar: ajan) — ayrıntı `SEF-NOTLARI.md`
- Gövde yeniden üretildi (omuz parçası büyütmek yetmiyordu).
- Fener ışığı x 262'ye taşındı (tabelayla çakışıyordu).
- Unhinged'de hücre 73,3 px (6 satır aynı kapı yüksekliğine sığar; kapı büyümez, tahta yeniden kurulur).
- `overtime` (Unhinged tabanı) kitin `retrigger` kancasıyla duyurulur (+1 spin); kitte ayrı kanca yok.
- Hat resimleri kurallarda SVG `<img>` (kitte hat bloğu türü yok; `metin` bloğu içinde).
- `moonWin`'den sonra 0,42 sn (turboyla kısalır) beklenir: kitin bar WIN sayımı (0,35 sn) `final`'dan önce biter (eskiden 0,15 sn'de
  kesiliyordu, bar doğrudan son tutara atlıyordu; `checks sayim`).
- Spin klibi yumuşatıldı (1,1 sn, `sine`): eskiden bir karede erişiminin %54'ü kadar sıçrıyordu, şimdi %36.
- Boşta hareket: logo nefesi (`logo.b0`, ambient saat), lentoda ay ışığı (`ayIsik`) ve sol direkte fener ışığı (`direkIsik`), bulutlar
  11/8 px/sn. `kanit hareket`: hiç kıpırdamayan blok (bar hariç) %13,1 → %10,2.

- Pençe darbesi: açık el ile kapalı el bilekte tek karede yer değiştirir (eskiden 0,1 sn saydam geçiş = yarı saydam ikinci el).

## Test araçlarında düzeltilenler (oyun değil)
- `kanit02`: her kare düz renk denetiminden geçer; yeni `tam` parçası tam ekran kareyi (`AW27-tam.jpg`) kaydeder ve kurt adamın
  sembolleri ne kadar örttüğünü ölçer (`qa/kanit/maskot-hareket.json` → `ortme`; kontrol: kukla gizlenince kare değişmeli).
- `checks yer`: zemin bandı iki sprite (degrade üst + düz alt); birlikte barı örtmeleri yeterli. Görünürlük Pixi 8'de `worldVisible`
  olmadığından üst zincirin `visible`/`alpha` değerinden hesaplanır.
- `checks para`: BTC denemesi geçerli bir yapılandırmayla (bakiye 12,345678 tam sayı birim; min/adım bahis 0,001).
- `checks kart` büyük kazanç: iki tam koşuda (1280×720, sonra 720×1280) "kartlı" ekran görüntüsü tek düz renk geldi (~5 KB PNG; başsız
  tarayıcı yakalama hatası, grup tek başına geçiyordu). Test artık böyle bir kareyi dondurulmuş sahneyi bir kez daha çizip yeniden çeker;
  sahne değişmez. Son tam koşu 171/171.

## Sonuçlar (2 Aralık 2026)
- `checks` 171/171 · `ui-olcum aw` 820/0 · `kanit` 6/6 parça · `kanit02` maskot ölçütleri 4/4 · AI-REVIEW 0 FAIL · paket `release/v0.1.0/`.
- Kare hızı ve yerleşim `qa/kanit/olcum.md`; yükleme notu `YUKLEME-TR.md`.

## Bilinen sınırlar
- Testler başsız Edge'de yazılım çizimiyle; fps sayıları o ortamın (bkz. `qa/kanit/olcum-fps.json`).
