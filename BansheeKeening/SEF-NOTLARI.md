# AW42 Banshee Keening — şef notları

## Aşama A (4 Aralık 2026, Aşama A ajanı)
Brif `orkestra/k1-4aralik/SLOT-ASAMA-A.md`, konsept `orkestra/k1-4aralik/K1-SLOT.md` §6 AW42-A. Klasör `kits/sablon-oyun`'dan kopyalandı
(publish/release/qa hariç), port **8970** (`tools/ayar.json`; 8970–8979 boştu, hiç sunucu açılmadı). Commit, Studio, sahibe soru yok.

Teslim: `art/k2/` (`tabaka.jpg` = şefe tek sayfa, `K2-PUAN.md` öz puan 8/8) · `engine.js` (= `game/engine.js`) · `math/` (`run.js`,
`verify.js`, `ayar.json`, `report.json`, `validation.json`, `oynaklik.json`, `OLAYLAR.md`, `DURUM.md`, `build.log`, `verify.log`; ayar
araçları `probe.js`, `tune.js`, `kuyruk.js`) · `publish/` · `TASARIM.md`.
Görsel harcama **0,2885 $** (6 çağrı, `art/gen/spend.jsonl`; Aşama A tavanı 0,55 $, oyun toplamı 1,85 $). Ses yok.

### Kararlar (karar: ajan)
- karar: ajan (K2) — `k2_v1` ölçüden kaldı (canlı %8,5, ayrıntı 0,82, zemin/tahta 1,39×, dış sütunlar 6 hücre); `k2_v2` v1'i ref alıp
  arka planı sadeleştirdi ve parlattı, dış sütunları 5'e indirdi: geçti.
- karar: ajan (semboller) — kuzgun yerine **Harp** (koyu zeminde koyu nesne kuralı), gümüş tarak BONUS sembolü oldu; 4 yüksek: Bell <
  Lantern < Harp < **Brooch (H1)**. Harfler tombul vitray cam: 10 safir · J yosun · Q mor · K yakut · A kehribar.
- karar: ajan (dizilim) — `semboller-tahta.png` kodla (`art/gen/k2_dizilim.py`): kare 80 px hücre, FILL 0,88, 5-6-6-6-6-5 + 60 px şerit.
  12. parça gül pencere (çarpan göstergesi, sembol değil).
- karar: ajan (yol çarpanı) — yoldaki banshee çarpanları **toplanır** (konseptte One Scream "çarpılır"); çarpımla Storm ortalaması 8.800×'e,
  Last Keen hep kapa gidiyordu. Banshee'li sütun yolda 1 sayılır, yol en az bir gerçek sembol ister.
- karar: ajan (gül) — gül pencere, bedava spinde pencereden **çıkan** banshee'nin çarpanını emer (iniş başına +1 değil); yeniden tetik
  +5 spin ve gül ×2 (The Last Keen'de ×3), gül en çok ×1000, banshee en çok ×20.
- karar: ajan (sekme) — Storm ve Last Keen'de banshee pencere kenarından **bir kez** seker (konsept: en çok 3 gidiş-dönüş; 3 sekişte
  banshee'ler ×20'de pencerede kalıyordu).
- karar: ajan (Storm of Wails) — gül ×4'ten başlar, her bedava spinde en az bir banshee iner (konsept: "her spin bir banshee").
- karar: ajan (The Last Keen) — 12 spin, gül ×10, kemer 6-7-7-7-7-6, ilk spinde 4-5-6. sütuna üç banshee; tur en az 300×: spinler bitince
  toplam altta kalırsa ek spin (`overtime`), 200 ek spinden sonra fark eklenir (kitaplarda olmuyor).
- karar: ajan (One Scream) — iki banshee birlikte iner, gül tek atışta ×2/×3/×5/×10/×25/×50/×100'e sıçrar ve tur boyunca sabit kalır,
  harfler seyrek (`T.weight.scream`), kazançsız tur dağıtılmaz (0 ödeyen alım yok).
- karar: ajan (ödeme birimi) — yol ödemesi 1/1000 bahis, spin toplamı × gül 1/100'e **aşağı** yuvarlanır; en küçük yol ödemesi 0,01×.
- karar: ajan (istif) — aynı sütunda üstteki ödeyen sembol 0,45 olasılıkla tekrarlanır (One Scream 0,65): 32.400 yolda taban isabeti
  %81'den ~%44'e indi, küçük taban × büyük çarpan dengesi.
- karar: ajan (kit) — `kit-kur` çalıştırılmadı; Aşama B kurar (şablonun `game/ui-buns`'ı hâlâ duruyor).
- karar: ajan (RTP hedefi) — her modda %96,22 (AW bandı 96,15–96,30'un ortası).

### Matematik özeti
`node math/verify.js` → **All checks passed.** (her kitap bağımsız kural kopyasıyla yeniden oynatıldı), `report.json` checks 18/18,
`publish/` 285 MB. Ayrıntı `math/DURUM.md`.
- RTP her modda **%96,220** (bant 96,15–96,30). Maks. **25.000×** her modda doğal turla (tabanda 1/3,27 M; sınır 1/10 M). Eğme |λ| ≤ 0,033.
- Std (× bahis): base **33,22** · Omen 61,27 · One Scream 422,6 · Wake 191,7 · Storm 382,9 · Mystery 881,6.
- P(≥5.000×) en çok %0,475, P(≥10.000×) en çok %0,124 (Mystery); sınırlar %1 / %0,2.
- Ek bonus The Keen (açılış spininde banshee iner ve yürür) tabanda **%9,56 (1/10,5)**, ort. 3,28 yeniden dönüş. Bonus tabanda ~1/411
  (Wake 1/450 · Storm 1/7.007 · Last Keen 1/10.040); Wake'te gül ×1 → ort. ×13,2, Last Keen'de ×10 → ×53,4.
- Mystery paylar birebir 25/33/34/8, her kitapta 1.–2. sütunda BONUS; Last Keen sonucu en az 300,01×, p10 643× (≥ 450), fiyat altı %0.

### Şefin bakması gerekenler
- `art/k2/tabaka.jpg`: üst sıra K2 / Keen anı / bonus girişi, alt sıra semboller tahtada / kapak / kapak ızgarası.
- Kapak taslağı yarı gerçekçi, güçlü kanca ama ızgarada gri-soluk; Aşama B'de arka plan parlatılacak. Izgara anahtarı
  `art/k2/kapak-izgara.jpg.anahtar.txt` (açılmadı).
- Wake ve Storm alım modlarında 25.000× tek kitaba dayanıyor (8 M / 4 M aramada 1'er kap): kural içinde, ama ince.
- One Scream doğal RTP %100,7 (eğme −0,028), Storm %94,9 (0,033); diğerleri ±0,4 puan içinde.
- Konseptten sapmalar yukarıdaki karar satırlarında: çarpanlar toplanır (çarpılmaz), tek sekiş (3 değil), gül çıkışta emer.
- Doğrulanmadı: Studio'nun kendi risk/volatilite hesabı, sahne ve RGS ile uçtan uca oynatma, tarayıcı (bu aşamada tarayıcı açılmadı).

## Aşama B (4 Aralık) — ajan kararları
- karar: ajan (tahta genişliği, şef notu 2) — eski kare kemer (açıklık ~1:1, yüksek alınlık) hücreyi ~65 px'te bırakıyordu; geniş, alçak sivri
  kemerli yeni çerçeve üretildi (`board/frame`, 0,85 yatay sıkıştırma). 16:9'da hücre ~91×75 px, tahta + çerçeve Y'nin ≥ %74'ü.
- karar: ajan (maskot yeri) — 16:9'da banshee kemerin üstünde değil **sağında**, her şeyin önünde, tam boy görünür (K2'de baş kemerin
  üstündeydi; o yerleşim tahtayı daraltıyordu). 9:16'da kemerin arkasından yükselir (baş ve saç kemerin üstünde, gül boynunu örter).
- karar: ajan (kollar, şef notu 4) — kollar kolluğun (sleeve) çocuğu ve altında çizilir; kolluklar şalın altında; saç başın arkasında.
- karar: ajan (yüksek semboller, şef notu 1) — sanat kutunun %88'i, her biri ayrı doygun renk: çan turuncu, fener turkuaz, arp altın,
  broş kırmızı; Wild turkuaz, BONUS mor. Kazanç klipleri ayrı hikâye (çan dili sallanır, fener alevi yükselir, arp tellenir, broş
  daldırıp yaylanır, banshee haykırır, tarak süzülür); klip denetimi ihlalsiz.
- karar: ajan (gül penceresi) — bonus çarpanı kemerin tepesinde kilit taşı gibi duran gül pencerede; yürüyüp çıkan banshee'nin
  çarpanı iz bırakarak güle uçar (büyüyen şey görünür).
- karar: ajan (ses) — parlak cam/çan istemleri marka kapısından geçmedi; tahta/bronz nesnelere çevrildi. `comb_one/two/three`
  `sym_harp`'ın 0/+3/+7 yarım ton takma adı (0 kredi). Sürekli ortam sesi yok (tıslama riski).
- karar: ajan (kapak, şef notu 3) — parlak arka plan (ay ışığı, turkuaz deniz, yeşil sarmaşık), banshee'de turkuaz göz ışığı ve saç
  ucu; gradyan `#0F3B4C`.
- karar: ajan (alım kartları) — amblemler oyunun kendi kesilmiş sprite'larından birleştirildi (yeni üretim yok, 0 $): `art/kes/amblem.py`.
- karar: ajan (One Scream) — tek tur alımı `acKapa` (tekrar oynanabilir), Werewolf "One Bad Night" ile aynı.
- Motor Aşama B'de değişmedi → `verify.js` yeniden koşulmadı (validation.json'daki motor sha'sı aynı).
- **Ses çakışması (ses-cakisma):** ilk koşuda mystery/bonus'ta 3 ihlal çıktı: `reel_stop` aynı anda 4 kopya, `anticipation` döngüsü
  her yavaş makarada kapanıp yeniden başlıyordu, `sym_wild` 200 ms ileriye kuyruklanıyordu. Düzeltme `game/sahne-oyun.js` ses
  köprüsünde: döngü yavaş makaralar boyunca açık kalır (reveal/slam/skip kapatır), her makara durma sesi 0,3 sn sonra 40 ms'de söner,
  0,12 sn'den uzun gecikmeli sesler zamanlayıcıyla başlar. Karar: ajan (kit `Ses.cal` `dur` yalnız döngülü olaylarda çalışıyor).
- **ai-denetim:** maks. kazanç sayacı Ogre'den kalma "10,000×" arıyordu; "25,000×" yapıldı, `checks kurallar`'a her modun RTP'si ve
  maks. kazancı için ayrı denetim eklendi. Karar: ajan.
- **kabuk-test popout:** kit aracı sonuçlarını `studio-kit/kits/ui-core/qa/kabuk`'a yazıyor; kit klasörüne yazmamak için aracın
  kopyası `qa/tmp/kabuk-popout.js` çıktıyı `qa/kabuk/`'a verir (testler aynı). Karar: ajan.
- **Maskot tam boy bakışı (4 Ara 15:25, oyundaki kare):** çenenin altında koyu dikdörtgen (boyun kısa kalıyor, saçın koyu iç yüzü
  ve kesik yaka görünüyordu), saçın sağ kenarı dikine kesik, şalın omuz üstleri düz kesik. Düzeltme: baş 24 birim aşağı (boyun
  yakanın içine girer, `art/kes/maskot.py` head y −2 → 22), `art/kes/kenar_yumusat.py` saçın sağ kenarını 60 px, şalın üst/yan
  kenarlarını 22 px yumuşatır (asıllar `art/kes/yedek/`). Sonra eklem, checks tam koşu, kanıt ve tabaka yeniden. Karar: ajan.
- **Durgunluk kapısı:** maskot düzeltmesinden sonraki kanıtta bar dışı hiç kıpırdamayan blok %12,9 çıktı (kapı ≤ %12; çerçeve
  sütunları, kemer tepesi, pencere eşiği, sol alt ağaç ve sağ alt harabe). Çerçevenin önünde ve uçurum zemininde süzülen soluk
  turkuaz ruh ışığı zerreleri eklendi (`hayatYer`, ortam yayıcıları) → %10,8. Karar: ajan.
