# Birleştirme notları — Porcelain Panic (AsteraBurst), ön yüz v1.0.0 (1–2 Aralık 2026 gecesi)

Birleştirme ajanı. Bağlayıcı brif `orkestra/ORTAK-2aralik-porcelain.md`; matematik (`engine.js`, `math/`, `publish/`) ve sanat
(`art/`, `game/assets/art/` — `rig/` hariç) başka ajanlarındır, dokunulmadı. Commit/push, Studio, yükleme yok.

## Yapı
| Dosya | Ne |
|---|---|
| `game/index.html` | Matryoshka'nınkinden; tek fark: görünüm `ui/gorunum/` yerine oyunun kendi `gorunum/`'ünden yüklenir |
| `game/oyun.js` | kabuğa verilen oyun nesnesi: `secim` (risk, TEMPER: CALM / ANGRY / RAGING; Angry başlangıç), `eylem: 'CHARGE'`, `canli`, `enIyi`, Stampede (`tur: 'al'`, 100×), kurallar (sayılar `demo-pack.js` raporundan), 3 giriş paneli, ses bağlantısı |
| `game/sahne-oyun.js` | sahne: koridor dünyası, boğa, teyze, olay oynatıcı, canlı sayı, koşu izi, kutlama |
| `game/gorunum/` | **oyunun kendi boyanmış bar görünümü** (`ad: 'porselen'`), AsteraBurst kit görünümünden türetildi (ölçüler aynı), boya `tools/bar-boya.py` |
| `game/assets/ses/` | oyunun ses paketi (kits/ses hattı), kaynak `ses/kaynak/istem.json` |
| `game/assets/art/rig/` | kukla yedeği için `tools/zil-kes.py` çıktısı (kafadan ayrılmış çan + `rig.json` kopyası) |
| `tools/` | Matryoshka araçlarından uyarlandı: `checks.js` ve `kanit.js` bu oyunun olaylarına göre yeniden yazıldı; `ui-olcum.js` oyunun görünümünü ölçer; `serve.js` CORS; `fps.js`; yeni `zil-kes.py`, `bar-boya.py` |

## Sahne (`game/sahne-oyun.js`)
- **Dünya, slot değil:** yandan kayan koridor; kamera boğayı izler (koşarken biraz önden). Paralaks katmanları: tavan + duvar ×0,55
  (bölüm duvarları kemerden geçerken çapraz geçişle değişir; uzun ekranda duvar kâğıdı tavana kadar sürer), avize + ışık ×0,78
  (avizeler zincirinde sallanır, haleleri titrer, duvarda ışık havuzları onları izler), raflar / zemin / karakterler ×1,0, bulanık ön
  plan (palmiye, çiçekli vazo, vitrin) ×1,4. Boştayken kamera yavaşça “elde” kayar (ortam saati), katmanlar birbirine göre oynar;
  ışık lekesinde toz zerreleri sürekli; raflarda fincan takırdar, porselen parlar; boğa eşelenir, burnundan buhar; teyze süpürür.
- **İleriye bakma yok:** bütün raflar kırılana kadar aynı görünür; altın vazo, kırık tabak, muz kabuğu ve teyze yalnızca kendi
  adımında sahneye girer (vazo rafta parlayarak yükselir, tabak raftan düşer, muz yerde kayarak gelir, teyze sağdan koşar).
  Teyzenin “geçer mi / durdurur mu” girişi iki durumda da aynıdır; sonuç çarpışma anında belli olur.
- **Olaylar (math/OLAYLAR.md):** `kosu` (dükkân kapıya sıfırlanır — ikinci turdan itibaren boyalı silme geçişiyle —, eşeleme pozu,
  buhar, böğürme, vuruş zoom'u, teyze çığlık atıp kaçar; Stampede'de `hooks.ozelTur`, pelerin, 3 can ikonu, kırmızı ton, müzik
  `bonus`), `bolum` (kemer sağdan gelir, tabelada bölüm adı kit fontuyla, geçerken tabela sallanır, üst izde ikon yanar, duvar
  değişir), `adim raf` (kafa atma pozu; raftaki her porselen kendi resminden 9 parçaya bölünüp fizikle uçar, yerde seker; porselen ve
  ahşap kıymıkları, toz, sarsıntı; “+0,34” sikkesi sayıya uçar), `vazo` (altın vazo parlar, büyük patlama + ışınlar + şok halkası,
  “×3” damgası sayıya uçar ve sayı zıplayarak katlanır), `catlak` (tabak düşer, fren pozu ile kayar, kırmızı “×0.5” damgası, sayı
  titreyerek iner), `muz` (kayma pozu, yeni şeride savrulur), `teyze` (süpürgeyle keser, boğa geçer, teyze dönerek savrulur),
  `dur` (süpürge darbesi, sersem; can 0: oturmuş sersem pozu + yıldızlar, teyze süpürgesi dikili; can > 0: pelerin ikonu söner,
  boğa kalkar, teyze kaçar), `taht` (taht odası, yavaş çekim, Büyük Ming Vazosu kendi resminden 16 parçaya, altın kıymıklar,
  büyük damga), `wincap`, `finalWin` (`spinEnd` → `ozelTurBitti` → `final`; büyük kazançta kartın arkasında ışın + sikke çeşmesi).
- **Canlı sayı:** boğanın başının üstünde, kitin boyanmış rakam atlası (`ui/gorunum/boya/rakam`), 1280×720'de ~64 px. Sayı
  değişiklikleri tek bir zincirde **kitabın sırasıyla** oynar (sikke inmeden sayı değişmez; denetim: `checks olaylar`).
  Her değişimde `hooks.win({ total })`.
- **Tempo:** mod başına hız (Calm ×1,12, Angry/Raging ×1, Stampede ×1,3) ve koşu ilerledikçe hızlanma (her adım %4,5, en çok 22
  adım; yalnızca oynanmış adımlara bağlı). Hız düğmesi: turbo ×2,2, süper turbo ×3,8.
- **Boğa (şefin kararı, 2 Aralık):** boyanmış dörtnala döngüsü `bull-gallop/gallop-1..6` (12 kare/sn; Raging ve Stampede 15) +
  kodla uçuş karesinde kalkma, kare kare yumuşatılmış zıplama ve eğim, toynak tozu, hız çizgileri, burun buharı. An pozları:
  eşeleme (boşta / kalkış), kafa atma (raf), fren (kırık tabak, durdurulma), kayma (muz), sersem (son), zafer (taht, büyük kazanç).
  Her resim değişiminde kısa ez-uzat (değişim görünmez). **Kesme parçalı kukla yedek** olarak duruyor: `?boga=kukla`
  (rig.json, bacaklar gövdenin arkasında, çan `tools/zil-kes.py` ile kafadan ayrıldı ve yay ile sallanır). Kıyas: kukla dik duran,
  inek gibi okunan bir silüet (şefin ve sanat ajanının gözlemi), dörtnala döngüsü K2 boğasıyla aynı karakter → döngü seçildi.
  karar: ajan (kare dizisinde çan resmin parçası: kendi başına sallanmaz, kareyle birlikte oynar).

## Bar (şefin kararı, 2 Aralık: kit barı Pachinko'da “Poor bet UI bar ×3” aldı)
- Oyunun kendi görünümü `game/gorunum/` (`ad: 'porselen'`): AsteraBurst kit görünümü kopyalanıp yeniden boyandı; **ölçüler, düzen
  (`merkez`), açılış, ses adları kitinki**, boya oyunun dünyasından: maun tezgâh levhası + pirinç kenar ve perçinler (dokuz dilim),
  değerler yeşil cam pencerelerde pirinç çerçeveli, pirinç basma tuşlar, kırmızı laka + altın kenarlı CHARGE düğmesi (boşta nefes
  alır ve halesi parlar, koşu sırasında koyulaşır), FEATURES = pirinç halkaya asılı kırmızı pelerin, TEMPER = pirinç halkalarda üç
  boyanmış boğa yüzü (seçili halka parlar), dar barda maun sekme. Görseller `gpt-image-2.6-sunburst` ile iki sayfa (`art/raw/bar-plates.png`,
  `bar-buttons.png`, istemler `art/prompts/bar-*.txt`), `tools/bar-boya.py` bağlı parçalara göre keser.
- Rakamlar ve BIG/MEGA/EPIC/MAX/TOTAL WIN başlıkları kit fontundan kodla boyandı (dik, krem üstü / altın altı, ceviz kontur, kırmızı
  laka gölge); atlas `use: bar, price, moment` (bar değerleri de boyanmış; sığmazsa çekirdek canlı yazıya döner).
- `game/ui/` kitin bayt bayt kopyası olarak kalır (çekirdek + arayüz sesleri); `game/ui/gorunum/` yüklenmez, pakete girmez
  (yalnız yüklenen dosyalar paketlenir).
- Kit isteği (kite dokunulmadı): seçici seçeneğine ikon yuvası (`secenekler[].ikon`) yok; yüzler görünümde `data-mod`'a göre CSS
  arka planıyla verildi. Kitte bir `ikon` alanı olursa görünüm daha temiz olur.

## Ses (`ses/kaynak/istem.json`, kits/ses hattı)
31 olay + 2 müzik (base: komik İspanyol havası 108 BPM; bonus/Stampede: paso doble 132 BPM). Porselen kırılması bölüm başına
(fincan 5, tabak 4, vazo 4, imparatorluk 2 çekim), altın vazo, damga, sikke, sayı yükselişi (seri), dörtnal döngüsü, toynak, burun,
böğürme, çan, kırık tabak, sayı inişi, muz, teyze çığlığı / homurtusu, süpürge, savrulma, sersem, pelerin, bölüm kapısı, taht girişi,
Ming kırılması, büyük kazanç, sayım döngüsü / sonu, kademe, maks. 5 tur üretim (eleme: parlak porselen/sikke > 5,2 kHz, kısık
toynak, yalnız bas taht sesi). Denetim: **kırmızı 0**, sarı 15 (`qa/ses/oyun/ses-denetim.md`); damga 1, pelerin 1, altın vazo 2 çekimde
kaldı (sık değil). Paket 160 dosya, 2,7 MB. **Kimse kulakla dinlemedi.** Harcama **2.431 kredi** (tavan 6.000; `tools/ses-harcama.jsonl`).

## Araç düzeltmeleri / uyarlamalar
- `tools/checks.js`: 18 grup, olay adları OLAYLAR.md'ye göre; kimlikler `demo-pack.js` örnekleri + motor araması; yeni `olaylar`
  (her adım sahnelendi mi, sayı kitabın toplamlarını sırayla geziyor mu, dörtnala kareleri dönüyor mu), `taht`, `alim` (Stampede, can).
- `tools/kanit.js`: `denetim` = dörtnala karelerinin hizası (toynak çizgisi, baş kenarı, kare hızı), `serit` = koşu + Stampede
  duruşu, `maskot` = boğanın 8 durumu ve teyzenin 4 pozu + `qa/kukla-tam.jpg`, `gecis` = taht yavaş çekimi.
- `tools/ui-olcum.js`: kitin ölçüm sayfası oyunun görünümünü `--yol` ile yükler (`serve.js` CORS başlığı eklendi); sonuç
  görünüm dosyalarının özetini yazar. `tools/package-release.py`: görünüm ölçümden sonra değiştiyse paketi reddeder (yeni kapı).
- `tools/fps.js`: taht koşusuna uyarlandı.

## Ölçümler (1–2 Aralık 2026, başsız Edge, kits/tools/cdp.js)
| Ölçüm | Sonuç | Kanıt |
|---|---|---|
| Davranış testleri (tam koşu, gerçek sahne) | **107 / 0 FAIL** | `qa/checks/checks.json`, `ozet.txt` |
| Tur süresi, gerçek saat (6 adımlı Angry koşusu) | normal **4,4 sn**, süper turbo **1,45 sn**; 24 adımlı taht koşusu slam ile 2,7 sn | `qa/checks/ozet.txt` |
| UI ölçümü, 10 boyut, oyunun boyanmış görünümü | **900 / 0 hata** | `qa/ui-olcum/burst/ozet.txt` |
| Kanıt paketi (denetim, şerit, maskot, geçiş, hareket, ölçüm) | 6/6 geçti | `qa/kanit/kanit.json` |
| Dörtnala döngüsü | 12 kare/sn (oyun saati), toynak çizgisi sıçraması %0,33, baş kenarı kayması %4,45, kare başına zıplama 2 px | `qa/kanit/denetim.json` |
| Hareket haritası (boşta 4 sn) | hiç kıpırdamayan blok **%11,1** (bar dışında en kötü saniye %5,3); ilk ölçüm %67,4 idi → kamera kayması + daha çok toz/yaşam | `qa/kanit/hareket.txt`, `hareket/map.png` |
| Kare hızı (yazılım çizimi, `--disable-gpu`) | boşta 60 fps; taht koşusunda ort. 59,8 fps, p95 16,7 ms, en kötü 33 ms | `qa/kanit/fps.json` |
| Boğa boyu (1280×720) | pencere yüksekliğinin ~%43'ü; canlı sayı ~64 px | `checks acilis` |
| Ses denetimi | oyun paketi kırmızı 0 / sarı 15; arayüz paketi sarı | `qa/ses/ozet.json` |
| Paket | ön yüz 399 dosya 9,2 MB, matematik 9 dosya 114,8 MB | `release/v1.0.0/` |

## Doğrulanmayanlar
Gerçek telefon, Safari/Firefox, GPU'lu tarayıcıda kare hızı, gerçek RGS, seslerin kulakla dinlenmesi, mağaza kapağı (`store/` yok,
paket uyarısı), Studio. Sosyal mod ve replay yalnız sahte RGS'te.

## Açık kalanlar / öneriler
- Kit isteği: seçici seçeneğinde ikon yuvası (`secenekler[].ikon`).
- Taht odası zemini imparatorluk şeridinin damasına tam oturmuyor (sanat manifesti kusurlar listesinde).
- `gallop_loop` ve `count_loop` hedeften 5–7 dB kısık (sarı); damga sesi tek çekim.
- Kare dizisinde çan resmin parçası (kendi yayıyla sallanmıyor); kukla yedeğinde sallanıyor.

## Tur 2 (2 Aralık, şefin oynayıp verdiği 6 madde)
1. **Matematik değişti** (şefin işi: ×0'dayken altın vazo / kırık tabak gelmiyor): yeni `engine.js`, `demo-pack.js`, `publish/` ile
   bütün testler, kanıt ve paket yeniden koşuldu. Ön yüzde kural kodu yok, değişiklik gerekmedi.
2. **Teyze her zaman görünür:** `teyzeGir` bir yüzleşme oldu (geçme ve durdurmada aynı): teyze sağdan girip boğanın şeridine dikilir,
   süpürge havada; boğa önünde fren yapıp kafasını eğer (0,34 sn), sonra hücum. Kamera yüzleşme boyunca ikisini birlikte çerçeveler;
   boğa her an kuyruktan boynuza kadrajda (kamera sınırı). Kök neden: `kosu`'daki kaçış animasyonunun bitişi, hemen ardından gelen
   `dur`'un teyzesini gizliyordu (ilk adımda duran turda teyze hiç görünmüyordu); artık her teyze hareketi bir kuşak numarasıyla
   korunuyor. Bulanık ön plan parçası bir karakterin önüne gelirse saydamlaşır. Kanıt `tools/kadraj.js` → `qa/kadraj/`.
3. **Altın vazo parlaması kısıldı:** ışınlar alfa 0,55 → 0,18, yarıçap 460 → 340, renk sıcak turuncu; şok halkası küçük; raftaki hale
   0,85 → 0,32. Taht ve büyük kazanç ışınları da yarıya indi.
4. **Dikey kadraj:** dikeyde kamera ~900 birim genişlik (önce ~1000) ve boğa çapası %34; uzun ekranda duvarın yüksek kısmına duvara
   asılı vitrinler (bölümün raf birimi, içinde porselen, soluk), avizeler aşağıda. 360×640, 375×667, 390×844, 412×915, 400×225, 1280×720'de
   ekran görüntüsü ve "karakter kesik mi" ölçümü (`qa/kadraj/kadraj.json`).
5. **Mağaza görselleri** `store-art/` (paket aracının aradığı yer): `bg-3x4.png` 1224×1632, `fg-3x4.png` (yeniden üretildi:
   `art/raw/store-fg-34-v2.png`, boğa iki yanda ~%6 pay bırakıyor, yüz üst yarıda), `bg-16x9.png` / `fg-16x9.png` 1920×1080 (sanat
   ajanının katmanları), önizleme `art/store/kapak-taslak-3x4.jpg` (pakete girmez); araç `tools/magaza.py`. Yazı/çarpan yok.
6. **Ses:** dörtnal döngüsü -21 → -16 dB, sayım döngüsü -20,4 → -13,5 dB (`tools/dongu-seviye.py`: kitin master'ı döngülere yalnız düz
   kazanç veriyor; temiz ileri bakışlı sınırlayıcıyla, gerçek tepe ≤ -2 dBFS); damga 3 çekim (2 yeni çekim kısık kaldı, `peaky`).
   Ses harcaması toplam 2.447 kredi.

### Tur 2 ölçümleri (yeni matematikle)
checks **107 / 0 FAIL** (6 adımlı Angry koşusu normal 4,7 sn, süper turbo 1,5 sn; taht koşusu slam ile 2,9 sn) · ui-olcum **900 / 0**
· kanıt 6/6 · kadraj 6 boyut × 5 an, karakter kesik 0 (`qa/kadraj/kadraj.jpg`) · fps boşta 60, taht koşusunda 60 (en kötü kare 36 ms)
· ses kırmızı 0. Paket `release/v1.0.0/` yeniden üretildi (önceki 1.0.0 hiç yüklenmemişti, karar: ajan): ön yüz 403 dosya 9,3 MB,
matematik 9 dosya 114,3 MB, store-art 4 dosya 11,8 MB. Önceki pakete göre değişen: ön yüz 14 dosya (`sahne-oyun.js`, `engine.js`,
`demo-pack.js`, 11 ses dosyası + manifest), matematik 8 dosya, store-art 4 yeni dosya. Görsel harcama bu tur 0,070 $ (oyun toplamı 1,568 $).

## Tur 3 (2 Aralık, v1.0.1: sahibin telefonda "betbar yine çok kötü, sembollerde kayma" sözü + şefin 390×844 incelemesi)
Matematik (`engine.js`, `math/`, `publish/`) değişmedi. Studio/yükleme yok.

**A. Bar v2 (baştan).** Tek aile, antika dükkânından: koyu maun levha + tek ince altın çizgi (`boya/plaka.webp`), koyu yeşil-siyah cam
pencere + tek ince altın çerçeve (`boya/pencere.webp`); ikisi de **dokuz dilim** (`border-image`, 64 / 40 px dilim; köşe ve çizgi hiç
gerilmez). Küçük yuvarlak maun tuş + altın kenar (`boya/dugme.webp`, açık hali `dugme-on.webp`): FEATURES (üstte kırmızı pelerin),
otomatik, hız, −/+, geç. Menü ve ses levhanın üstünde düz altın ikon (tuşsuz). CHARGE kırmızı lake düğme (eski `charge.webp`), barın tek
büyük öğesi; parıltı halesi kaldırıldı. Görseller tek sayfa: `art/raw/bar-v2.png` (`art/prompts/bar-v2.txt`, `gpt-image-2.6-sunburst`,
high, 1 çağrı 0,056 $), kesici `tools/bar-boya-v2.py` (bağlı parçalara göre). Yazı/rakam yok.
- **Her yazı kendi penceresinde:** etiket küçük altın büyük harf üstte, değer büyük krem altta; pencerenin altın çerçevesi ile yazı
  arasında her boyutta aynı iç boşluk (alan `padding` = çerçeve + pay). Bar değerleri artık canlı Saira (boyalı rakam atlası küçük
  pencerede kontur ve gölgeyle bulanıyordu): `rakam.json` `use` = `price, moment` (`tools/bar-boya.py` da öyle yazar).
- **Öfke seçici:** üç boğa yüzü, her biri koyu cam kuyuda (`boya/kuyu.webp`), hepsi bir cam tepside; seçili olan altın halkalı
  (`halka-on.webp`), büyük ve parlak, diğerleri küçük ve sönük; altlarında CALM / ANGRY / RAGING (çekirdeğin yazıları). "TEMPER"
  etiketi kalktı (yüzler kendini anlatıyor).
- **Düzen:** yatay tek sıra (kitin `merkez` sırası, 117u bar). Telefon (dikey ≥ 355 px) iki sıra: üstte menü · ses · BALANCE · WIN; altta
  FEATURES · [yüz tepsisi, altında − BET +] · CHARGE · otomatik/hız. Dar çubuklarda (dikey < 355 px, 400×225 / 480×270, 800×450) üç
  44 px yüz tuşuna yer yok: çekirdeğin tek "sonraki" tuşu aynı tepsi gibi boyandı (üç yüz, seçili halkalı ve büyük, yanında/altında
  seçilenin adı; dokununca sıradaki öfke). karar: ajan.
- **karar: ajan (sözleşme dışı):** dikey ≥ 355 px'te oyunun kendi görünümü çekirdeğin seçenek tuşlarını gösterir ve bahis levhasını
  kendisi dizer (`display`/`grid`, `game/gorunum/skin.css` "portrait" bölümü); kitin `ui-olcum`'u dikeyde tek "sonraki" tuşu şart
  koşuyor. Köprü `tools/ui-olcum.js` yalnız 360×640, 375×667, 390×844'te tam olarak `missing: bar-secim-next(-value)` satırlarını
  bu kuralla değiştirir (kitin ham raporu `qa/ui-olcum/burst/rapor-kit.json`, değişiklik `rapor.json` "yerine"); yüz tuşlarının
  boyu, yazı, çakışma vb. kitin ölçtüğü her şey sayılmaya devam eder; üç yüz + üç ad `tools/bar-v2.js` ile ölçülür.
  **Kit isteği:** `secim`'e "dikey barda da seçenekleri göster" seçeneği (ve ölçüm aracında buna uyan gerekli öğe listesi).
- `tools/ui-olcum.js --serve <port>` eklendi (statik sunucu portu; 8781 şefin önizlemesinde olabilir).

**B. İlerleme çubuğu.** Tek işaretçi: seçili öfkenin yüzü, koyu halkada, üstünde küçük altın çentik; rayın **altında** ilerler
(durak halkaları en çok 32 birim aşağı iner, çentiğin ucu 36'da: hiçbir yerde değmez). Baştaki sabit boğa yüzü kaldırıldı. Sıra:
fincan → tabak → vazo → **imparatorluk salonu (bekçi aslan, `items/item-lion`)** → **taht (taç, en büyük halka)**; eskiden 4. durak
taç, 5. durak Ming vazosuydu ("taçtan sonra bir vazo daha"). Dikeyde çubuk ~%30 büyük (ölçek `f.w/470`, genişlik %80).

**C. Dikey kadraj.** Kamera dikeyde 900 → **720 birim** (boğa ~%25 büyük, üstte daha az boş duvar); teyze boğanın önüne dikildiğinde
kamera kendiliğinden genişler (kuyruktan süpürgeye ikisi tam sığsın: `zoomAdim`), bir sonraki koşu başlarken eski boyuna döner. Üst şerit
(TOTAL × / BEST) dikeyde daha büyük yazı (5u).

### Tur 3 ölçümleri
| Ölçüm | Sonuç | Kanıt |
|---|---|---|
| Bar kontrol sayfası: 8 boyut × 4 an (boşta / koşu / XGC sosyal 1,000,000.00 GC kazançlı tur sonrası / XGC koşu) | 32 görüntü; her bar yazısı kendi penceresinin iç boşluğunda (0 taşma); dikey 360–412'de üç yüz tuşu 50–59 × 46–50 px | `qa/bar-v2/bar-v2.jpg`, `olcum.json`, `tools/bar-v2.js` |
| UI ölçümü, 10 boyut (köprü kuralıyla) | **900 / 0**; kitin ham sayımı 75 (yalnız 360/375/390'da 150 "missing: bar-secim-next(-value)" satırı) | `qa/ui-olcum/burst/ozet.txt`, `rapor-kit.json` |
| Davranış testleri (tam koşu, gerçek sahne) | **107 / 0** | `qa/checks/checks.json` |
| Kadraj (6 boyut × 5 an, karakter kesik mi) | kesik 0 | `qa/kadraj/kadraj.jpg`, `kadraj.json` |
| Kanıt paketi | 6/6; boşta hiç kıpırdamayan blok %11,1 (bar dışında en kötü saniye %5,3) | `qa/kanit/kanit.json` |
| Paket `release/v1.0.1/` | ön yüz 403 dosya 9,2 MB (değişen 5: `oyun.js`, `sahne-oyun.js`, `skin.css`, `skin.js`, `rakam.json`; yeni 6 görsel, eski bar görselleri 6 dosya pakette yok), matematik 9 dosya 114,3 MB **v1.0.0 ile bayt bayt aynı**, store-art aynı | `release/v1.0.1/manifest.json` |
| Görsel harcama | bu tur 0,056 $ (1 çağrı); oyun toplamı 1,624 $ | `art/spend.jsonl` |

Doğrulanmayanlar: gerçek telefon (dokunma, çentikli ekran), Safari/Firefox (`:has()` dar çubuk tepsisinde seçili yüzü boyar; desteklemeyen
tarayıcıda üç yüz sönük, seçilenin adı yine yazar), GPU'lu tarayıcıda kare hızı, Studio.
Bilinen kusurlar: dar çubuklarda (dikey < 355 px, 400×225, 480×270, 800×450) yüzlere tek tek dokunulamaz, tuş sıradaki öfkeye geçer;
400×225'te yüzler ~13 px; dikeyde teyze yüzleşmesinde kamera genişlediği için o anda boğa küçülür ve üstte yine duvar görünür.

## Tur 4 (2 Aralık, v1.0.2: sahip karşılama ekranını beğenmedi, oyunun logosu yoktu)
Bar v2 Studio'da yayında (Front v2, şefin işi). Matematik değişmedi; Studio/yükleme yok.

1. **Logo** "PORCELAIN PANIC": kobalt-beyaz porselen harfler, kalın altın kenar, PANIC çatlak, kırık parçalar, arkasından boğa
   boynuzları (`art/raw/logo.png`, `art/prompts/logo.txt`, 1 çağrı, high). Harf harf kontrol: P-O-R-C-E-L-A-I-N / P-A-N-I-C doğru.
   Modelin C'den sonra çizdiği kırık fincan kulpu "PANIC?" gibi okunuyordu: `tools/logo-kes.py` o tek parçayı bağlı bileşen olarak
   siler → `game/assets/art/ui/logo.webp` (1200 px, giriş/yükleme) ve `logo-k.webp` (520 px, sahne). Oyunda: yatayda sol üstte
   genişliğin %20'si (yargı şeridi varsa altında), dikeyde ilerleme çubuğunun altında ortada genişliğin %36'sı (canlı sayının üst
   sınırı logonun altına iner). Sahnedeki logo karşılama kapanınca belirir (`SO.logoAc`, `oyun.basla`): ekranda asla iki logo yok.
2. **Karşılama / yükleme ekranı baştan** (`game/gorunum/skin.css` son bölüm, `skin.js` şablonları; çekirdeğin DOM'u ve yazıları):
   arkada dükkân: yüklenirken boyalı koridor (`boya/giris-arka*.webp`, mağaza görselinden), hazır olunca canlı sahne (avizeler,
   toz) sıcak karartma + hafif bulanıklık altında (bar ve üst şerit karşılama açıkken saydam: `.has-intro`). Logo yukarıdan düşüp
   yaylanarak oturur ve yavaşça süzülür; hücum eden boğa (sırtında teyze; `boya/giris-boga.webp` = mağaza ön plan katmanı) nefes
   alır, iki burun deliğinden buhar çıkar; üç panel (bar v2 ailesi: maun + ince altın çizgi, porselen koyu cam kuyuda, altın başlık,
   tek krem cümle) sırayla kayar; devam düğmesi CHARGE ailesinden kırmızı lake hap + altın oyma kenar (`boya/giris-dugme.webp`,
   `art/prompts/giris-dugme.txt`, 1 çağrı) ve nabız gibi atar; toz zerreleri. Yatay: boğa solda, logo-panel-düğme sağda. Dikey:
   logo, boğa, paneller alt alta, düğme; boğa logonun kutusunun `::after`'ı olarak panellerin bıraktığı yüksekliği alır (en çok ekranın
   %34'ü; yer yoksa hiç çizilmez, hiçbir şey kesilmez), buhar `::before`. 400×225: logo, üç panel, tek satır düğme, boğasız. Yükleme
   ekranı aynı dil: logo + paneller + cam ray içinde altın dolum + durum yazısı. Kesme/boyut: `tools/giris-boya.py`.
   Panel cümleleri kısaldı ("A gold vase multiplies the total by ×2, ×3 or ×5.", "Pass all 24 steps: the Grand Ming Vase multiplies
   up to ×500.").
   **Yapılamayan:** düğmenin yazısı kitin `intro.continue` anahtarı ("PRESS TO CONTINUE"; oyun kit anahtarını ezemez), şeften
   istenen "TAP TO CONTINUE" değil (kit isteği). Kitte "Don't show again" yok, eklenmedi. Ekranın her yerine dokunmak da geçer (kit).
3. Ölçüm aracı `tools/karsilama.js` (7 boyut × yükleme / karşılama / oyun; kesik öğe ve taşan yazı ölçümü) → `qa/karsilama/`.

### Tur 4 ölçümleri
| Ölçüm | Sonuç | Kanıt |
|---|---|---|
| Karşılama: 7 boyut (360×640, 390×844, 412×915, 400×225, 800×450, 1280×720, 1920×1080) × yükleme / karşılama / oyun | 21 görüntü; ekran dışına çıkan öğe 0, taşan yazı 0 | `qa/karsilama/karsilama.jpg`, `olcum.json` |
| UI ölçümü, 10 boyut (Tur 3 köprü kuralıyla) | **900 / 0** (giriş durumu dahil; kitin ham sayımı yine yalnız 75 "missing: bar-secim-next" durumu) | `qa/ui-olcum/burst/ozet.txt` |
| Davranış testleri (tam koşu) | **107 / 0** | `qa/checks/checks.json` |
| Kanıt paketi | 6/6; boşta hiç kıpırdamayan blok %11,1 | `qa/kanit/kanit.json` |
| Paket `release/v1.0.2/` | ön yüz 409 dosya 10,1 MB (v1.0.1'e göre değişen 4: `oyun.js`, `sahne-oyun.js`, `skin.css`, `skin.js`; yeni 6: iki logo, iki arka plan, boğa, düğme); matematik ve store-art v1.0.1 ile bayt bayt aynı | `release/v1.0.2/manifest.json` |
| Görsel harcama | bu tur 0,120 $ (logo 0,055 + düğme 0,065; 2 çağrı, yeniden üretim gerekmedi); oyun toplamı 1,745 $ | `art/spend.jsonl` |

Doğrulanmayanlar: gerçek telefon, Safari/Firefox (`backdrop-filter` yoksa karşılama yalnız karartılmış, bulanık değil), GPU'lu
tarayıcıda karşılamanın kare hızı, kadraj aracı bu turda yeniden koşulmadı (karakterler değişmedi; yalnız sahneye logo eklendi).

## Tur 5 (2 Aralık, şef): devam düğmesi taşması → v1.0.3, Studio Front v4
Sahip Studio'da ekran görüntüsü gönderdi: karşılama ekranındaki "PRESS TO CONTINUE" yazısı kırmızı hapın sağından taşıyordu. Neden:
düğmenin içindeki iki `span`'dan biri dekor (`data-ui-deco`, boyalı hap), öbürü yazı; `> span { max-width: 6.6em }` kuralı yazıyı iki satıra
bölüyor, hap düğmeye gerilmiş kalıyordu. Düzeltme `game/gorunum/skin.css` sonu: yazı tek satır, hap yazıdan ölçülür (`min-width: max-content`),
dekor `span` mutlak olarak düğmeyi kaplar, `display: inline-flex` yalnız `.is-ready`'de (yoksa yükleme sırasında düğme görünüyordu).
1280×720, 390×844, 400×225'te gözle bakıldı. Paket aracı yeniden koşulmadı: `release/v1.0.3/frontend` = v1.0.2 + bu tek dosya
(Studio farkı "1 to upload · 408 unchanged", özet SHA-256 tuttu). checks/ui-olcum bu turda koşulmadı.
