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

## Düzeltme turu 2 Aralık 2026 gecesi (v0.2.0; iş tanımı `orkestra/k2-2aralik/DUZELTME-2aralik-gece.md`)
- Maskot: tek parça yeniden boyandı, 15 parça (gövde, baş grubu, iki kol, iki el + açık pençe); üretici `game/anim/uret-maskot.js`
  (`v2.json` eklemleri), kesici `art/tools/maskot_v2.py`. Anatomi `qa/kanit/anatomi.md`. Eski parçalar `art/eski-maskot-v1/`.
- Bonus girişi: `sahne-oyun.js` §6 (`SO.giris(ctx)`, `SO.girisBitti(o)`), `oyun.js` `bonusGiris` / `bonusGirisBitti` (kit 0.3.1).
  Bonus görünümü (`bonusGorunum`) artık girişin çıkışında kurulur; kitin sahnesi yoksa eski iris geçişi çalışır.
  Kanıt aracı: `SO.girisDurum()`, `SO.girisAdim(t)`.
- Hatlar: `hatSondur()` spin bitince 1,1 sn (turbo/otomatik 0,5) bekler, iz + tutarlar + karartma 0,4 sn'de söner; yeni spin keser.
- Mystery: `karartRenk 0xa6a6ae`, `zaman.makara.beklentiEk 0.7`.
- 9:16: kapı grubu `f.w / 905` (baş ekranda kalsın).
- Araçlar: `tools/kanit03.js` (maskot, giris, hat, mystery, kirpim → `orkestra/kanit03/`); ince adım (≤ 17 ms, adımlar arasında
  söz zinciri boşalır: ortam saati tik başına en çok 50 ms ilerler, büyük adımda solma görünmüyordu). `kare-birlestir.py` metin bloğu.
  `checks.js`: montaj testi yeni parçalara göre; kart testi bonus girişinde sahne modunu denetler; sayım testi `sahneHiz: 1` (şef).

## Bağımsız görsel denetim turu (2 Aralık gecesi, 20 KIRMIZI, `orkestra/kanit03/AW27/denetim/DENETIM.md`)
- K4 nedeni: hat tutar etiketi her hattın ORTA hücresine konuyordu. Tur 20'de 5 hat var: L2 hatları 3 ve 16 aynı orta hücreyi (2,3),
  H5 hatları 19 ve 29 aynı hücreyi (2,1) paylaşıyor; etiketler üst üste bindi, görünen toplam $5, WIN $7 (28 × ay ×25 = 700).
  Kök düzeltme: `hatTutar` her etikete kendi hattının boş bir hücresini verir (orta önce, sonra en yakın; `t.hucre` ile izlenir),
  hepsi doluysa yarım hücre aşağı kayar. Etiket toplamı = tur kazancı.
- Kök: baş/şapka erişimi artık ölçülüyor. `erisimOlc()` görünmez ikiz kukla ile her klibi 31 noktada poz verir, alfa-kırpık doku
  kutularından baş (ust/sol/sag) ve bütün figür (`E.g`) uç noktalarını çıkarır; yatay/dikey yerleşim bunu kullanır (K15, K14).
  9:16'da grup barın üstüne dibe hizalı (sandıklar yerde), tabela/fener 9:16'da gizli (K16, K17).
- Bonus girişleri: ipucu (`bonusintro-hint`) ve bar DOM'dan okunur, ad/sayaç bunların üstüne sığdırılır (K11, K19); kurt `girisKurtYer`
  ile bütün figür erişimine göre ekrana kenetlenir, alt bant zemin dokusu barın üstüne gölge verir (K8, K9, K10, K20).
  Çan kirişe asılı (`bell_kiris`, `bell_pervaz` üst katmanları, halka deliği pivot) (K6). Girişte direk yok, pençe açık (K7).
  Unhinged kapısı boyalı kapı parçaları (`art/tools/kapi_unh.py`, `giris/kapi_*.webp`), maske yok (K12, K13).
- Sanat: çerçevedeki yüzen ada silindi (K1), gövde altı yumuşak bitiş (K2), WILD şeridi yeniden (K18); kıymık `postKiymik` ile
  yere düşen parçacık (K3). K5 kitte (ui-core 0.3.2, kit-kur `--tam --ikinci yok`).
- Araç: `kanit03.js uc` (bütün klipler + girişler, iki boy, 50 ms, `qa/kanit/uc-olcum.json`); `kirpim` artık
  `kanit03/AW27-kirpim/<boy>/` + `LISTE.txt`, büyük kazanç ve bonus toplam kartının sayım ortası tam kare.

## Bonus toplam sahnesi (kit 0.3.3, `orkestra/k2-2aralik/TOPLAM-SAHNESI-GOREVI.md`)
- `oyun.js` `sayimSahnesi` / `sayimSahnesiBitti` → `sahne-oyun.js` §7 `SO.sayimSahnesi(tur, ctx)`, `SO.sayimSahnesiBitti`,
  `SO.toplamDurum()`. Yalnız `tur === 'bonustotal'`; başka tur hemen çözülür.
- Sahne = o bonusun giriş plakası duruş karesinde (`girisKur(kind, mod)`: `mod = { yer, bant, ipucu }`; sayı satırı kurulmaz),
  başlık = bonusun boyalı adı (yeni görsel yok), kurt `girisKurtKoy` ile: bütün figürü (her klip, kamera itişi) kitin tutar satırına
  ve başlığa değmeyene kadar küçülür. Tutarı kit yazar; satırın yeri `toplamBant()`: yatayda ekranın 0,6'sı, dikeyde başlığın
  hemen altı; boyu kitin kendi panelinden (`bonustotal-panel`), eni tutarın yazısından. Satırın arkasında koyu yumuşak havuz
  (tutarla birlikte gelir). Giriş 1,2 sn (otomatik 0,7), atla = duruş karesi, sayım bitince kurt kükrer; MAX WIN'de kurdun
  arkasında ışınlar + `max_win`. Bitiş 0,5 sn solma.
- `checks.js kart`: bonus toplamı artık sahne modunda denetlenir (is-sahne, CONTINUE yok, tutar metni ≥ 9 px ve ayrılan
  satırın içinde: yazının kendi kutusu `Range` ile). `kanit03.js toplam` (+ kırpımda) her bonus + kazanç sınırı: giriş, sayım
  ortası, duruş, iki boy.
- 16:9 hücre (75,9 < 76 px) kökü: canlı ikiz kuklanın erişimi takkenin yayıydı (react_big kalkışından sonra takke 17 birim
  yukarı fırlıyordu). Takke yayı `damping 5 → 9` (`uret-maskot.js`); başlık payı yine 10 birim; hücre 76,5 px.
  Erişim artık poz değil canlı koşu (`erisimOlc`: nefes, yaylar, bakış, geçişler; `SO.erisim.ustKim` hangi pozun belirlediğini yazar).
- Giriş sayı satırı ("12/15") adın üstüne biniyordu: satırın gerçek kutusu (`getLocalBounds`) ile yerleşir.
- Fener kıvılcımları (`SO.hayat.koz`): yayıcı sahne katmanında, fener plaka kabında (ölçekli, kaydırılmış); yer artık `arkaCiz`
  sonunda `arka.x0 + fener.x * arka.k` ile verilir (önce plaka koordinatı aynen kullanılıyordu). Oran 1,6/sn, ömür 2,6–4,4 sn:
  boşta hiç kıpırdamayan sokak sütunu (hareket haritası, barsız %13,5) için. Yeniden ölçülmedi (sahip CPU kararı).
- Kit 0.3.4 kuruldu (toplam ekrandayken bar boş, MAX WIN sayım bitince); oyun kodu değişmedi.

## 2. bağımsız denetim, 7 kırmızı (3 Aralık; ağır test "başla"dan sonra)
- **Y2 kan ayı:** ay yerinde kaldı, katman değişti. `art/tools/unh_on.py` aynı plakadan evin önünü (çatı çizgisi elle izlenmiş çokgen +
  kutu içinde gökten renkle ayrılan dirsek/zincir/tabela) `giris/unh_on.webp` + `.json` olarak keser; `GIRIS_KUR.unh` ayın üstüne koyar,
  plaka ışığıyla aynı ton (`on.tint`). Giriş ve toplam sahnesi aynı kodu kullanır.
- **Y4/Y5 tabela:** ana sahnedeki tabela sabit (salınım ve `tabelaSars` vuruşları kalktı, ortam olayındaki gıcırtı da). Büyük kazanç
  kartı açıkken (`kutlama` ya da atlanmış kartta `kartAcik`) tabela ve dirseği gizli (`tabelaGoster`). Full Moon plakasındaki boyalı
  tabela silindi: `art/tools/full_tabelasiz.py` (düzenleme `t5_full_tabelasiz`, yalnız tabelanın alanı geri yapıştırılır; asıl plaka
  `art/denetim-oncesi/giris/bg_full.webp`).
- **Y1 Unhinged kurdu:** boyu pencereye göre: `f = min(eski f (1,1; telefonda 0,72), (ayak − pencere üstü) / (361 + baş erişimi))`, erişim `ERISIM.g`,
  kamera itişi 1,06, pay %3. Bel bitişi yine kapı eşiğinde.
- **Y3 telefon büyük kazanç:** kart açıkken ay penceresinin çarpanı ve halesi söner (`ayOn.alpha`), kartın TAP TO CONTINUE yazısının
  altına her karede onun kutusunu okuyan yumuşak koyu şerit (`kartIpucu`, üst katman). Kit'e dokunulmadı.
- **Y6 ay altı leke:** toplam tutarının koyu havuzu bandın 2,4 katından 1,5 katına (genişlik 1,8 → 1,5); gökyüzüne çıkmıyor.
- **K18 WILD:** şerit 178 → 252 px genişlik, 1,12 kat boy (`art/tools/wild_serit.py`); harfler ~1,6 kat: 6×5 tahtada ~10 px,
  6×6'da ~9 px. `uret-semboller.js` BOX/FOOT güncellendi, semboller yeniden üretildi.
- `kanit03.js` kırpım klasörü `AW27-kirpim-v2`.
- Son zincir (3 Ara, kit 0.3.6): checks 174/174, ui-olcum 820/0, kanit 6/6 (hareket %11,8: iki yüksek bulut, huzme 0 16:9'da x 330,
  köz 2,6/sn), kirpim-v2 114 kare, paket `release/v0.2.0/`. Test aracı: `boyut` boyut komutunu en çok 3 kez yollar; `kart` aynı gelen
  resim çiftini yeniden çeker. Not: `package-release.py --help` diye bir seçenek yok, gerçek paketi üretir.
- v0.2.1 (3. denetim): toplam havuzu kaldırıldı (Y6); Unhinged giriş kurdu 9:16'da baş genişliği pencereye sığana kadar küçülür ve
  yatay sınırlanır (Y7; kök: plaka 9:16'da yüksekliğe göre 2,16× ölçekli, 0,72'de baş+kulaklar 720 px pencereden genişti); tabela
  0,35 sn söner; huzmeler bulut arkasında. `kanit03.js kirpim3` hedefli set (AW27-kirpim-v3). Hareket %12,0 (sınırda).
